-- MeetLore Dịch vụ: gian hàng của đối tác có đăng ký kinh doanh, đặt chỗ giữ 2 phút, đối soát phí nền tảng.
-- Phần Tri thức giữ nguyên. Cả phần Dịch vụ tắt mặc định (cờ services_enabled); chỉ admin và người duyệt thấy khi cờ tắt.
-- Thiết kế: https://claude.ai/artifact/BjrQtyZ7AGSFX7jmpfKWdf · Điều khoản dự thảo: https://claude.ai/artifact/FnLaVgMJNaPVWsBvGEtuPP

-- ===== Cờ, cài đặt, vai trò =====
insert into public.platform_flags values
  ('services_enabled', false, 'Mở phần Dịch vụ đối tác cho mọi người dùng'),
  ('payments_in_app', false, 'Cho khách chọn "Thanh toán qua MeetLore" (cần cổng trung gian được NHNN cấp phép)')
on conflict (key) do update set note = excluded.note;

insert into public.platform_settings(key, value) values
  ('service_fee_bp', 1000),          -- phí nền tảng, phần vạn: 1000 = 10%
  ('service_rehold_max', 2),         -- số lần khách được "chờ thêm" sau khi hết giờ giữ chỗ
  ('service_rehold_window_min', 10), -- chỉ được chờ thêm trong 10 phút sau khi hết giờ
  ('service_request_hours', 24)      -- yêu cầu của khách nhận báo giá trong 24 giờ
on conflict (key) do nothing;

create or replace function public.public_flags() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(key, enabled), '{}') from platform_flags
  where key in ('invite_required','verification_photo','verification_in_person','message_translation','points_redemption','sponsor_screen','daily_figure','services_enabled','payments_in_app')
$$;

alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles add constraint user_roles_role_check
  check (role in ('admin','moderator','content_reviewer','verifier','service_reviewer','finance'));

create or replace function public.is_service_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin','service_reviewer'))
$$;
create or replace function public.is_finance() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin','finance'))
$$;
create or replace function public.services_open() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from platform_flags where key = 'services_enabled'), false) or is_service_staff()
$$;

alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check check (kind in (
  'message','intent','verification','urgent_report','notice','session',
  'svc_booking','svc_rebook','svc_confirmed','svc_declined','svc_expired','svc_cancelled','svc_request','svc_offer',
  'svc_provider','svc_settlement','svc_feedback','svc_review','svc_booking_message'));

-- ===== Bên A của hợp đồng đối tác (một dòng) =====
create table public.platform_company (
  id boolean primary key default true check (id),
  legal_name text not null, address text not null, tax_code text not null, phone text not null, email text not null,
  representative text, updated_at timestamptz not null default now()
);
insert into public.platform_company(legal_name, address, tax_code, phone, email, representative) values
  ('Công ty TNHH XD và TM Siêu Hà', '4/24 Đặng Tiến Đông, Phường Đống Đa, TP Hà Nội, Việt Nam', '0101039719', '024 38331155', 'meetloreapp@gmail.com', null)
on conflict (id) do nothing;

-- ===== Ngành, thời gian giữ chỗ, khối trang Home (đổi bằng SQL, không cần build lại app) =====
create table public.service_sectors (
  code text primary key check (code ~ '^[a-z_]{2,20}$'),
  name_vi text not null, name_en text not null,
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  letter text not null check (char_length(letter) between 1 and 2),
  required_docs text[] not null default '{business_license,id_card,photos}',
  sort int not null default 0, active boolean not null default true
);
insert into public.service_sectors(code, name_vi, name_en, color, letter, required_docs, sort) values
  ('stay', 'Lưu trú', 'Stay', '#1D4ED8', 'L', '{business_license,id_card,security_cert,photos}', 1),
  ('food', 'Ăn uống', 'Food', '#F59E0B', 'Ă', '{business_license,id_card,food_safety,photos}', 2),
  ('travel', 'Lữ hành, vận chuyển', 'Travel & transport', '#6D28D9', 'H', '{business_license,id_card,travel_license,photos}', 3),
  ('guide', 'Dẫn tour', 'Tour guide', '#0F766E', 'D', '{id_card,guide_card,photos}', 4),
  ('sight', 'Tham quan', 'Sightseeing', '#BE123C', 'T', '{business_license,id_card,photos}', 5),
  ('experience', 'Trải nghiệm', 'Experiences', '#84CC16', 'N', '{business_license,id_card,photos}', 6),
  ('other', 'Khác', 'Other', '#6B7280', 'K', '{business_license,id_card,photos}', 7)
on conflict (code) do nothing;

-- Thời gian đối tác phải xác nhận một đặt chỗ. Mặc định 2 phút cho mọi ngành; đổi bằng SQL, ví dụ:
--   update service_hold_rules set hold_seconds = 90 where sector = 'food';
create table public.service_hold_rules (
  sector text primary key references public.service_sectors(code) on delete cascade,
  hold_seconds int not null default 120 check (hold_seconds between 30 and 600)
);
insert into public.service_hold_rules(sector, hold_seconds) select code, 120 from public.service_sectors on conflict (sector) do nothing;

-- Các khối trên trang Home: dải trượt đối tác, nhà tài trợ, hoạt động. image: đường dẫn trong bucket media hoặc https://.
-- link: đường dẫn trong app (bắt đầu bằng /) hoặc https://.
create table public.home_blocks (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('carousel','sponsor','activity')),
  sort int not null default 0, active boolean not null default true,
  starts_on date not null default current_date, ends_on date,
  title_vi text not null check (char_length(title_vi) between 1 and 80), title_en text check (char_length(title_en) <= 80),
  subtitle_vi text check (char_length(subtitle_vi) <= 120), subtitle_en text check (char_length(subtitle_en) <= 120),
  tag_vi text check (char_length(tag_vi) <= 30), tag_en text check (char_length(tag_en) <= 30),
  image text check (image is null or image ~ '^(https://|[a-z0-9][a-z0-9/_.-]{0,200}$)'),
  link text check (link is null or link ~ '^(/|https://)'),
  sector text references public.service_sectors(code),
  created_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on)
);
create index home_blocks_kind_idx on public.home_blocks(kind, sort);

-- ===== Đối tác và gian hàng =====
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  entity_type text not null default 'household' check (entity_type in ('company','household','individual')),
  legal_name text not null check (char_length(trim(legal_name)) between 2 and 200),
  trade_name text not null check (char_length(trim(trade_name)) between 2 and 120),
  tax_code text check (tax_code is null or tax_code ~ '^[0-9]{10}(-[0-9]{3})?$'),
  sector text not null references public.service_sectors(code),
  address text not null default '' check (char_length(address) <= 300),
  lat double precision check (lat between -90 and 90), lng double precision check (lng between -180 and 180),
  phone text check (phone is null or phone ~ '^[0-9+ ().-]{8,20}$'),
  email text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  description text not null default '' check (char_length(description) <= 2000),
  languages text[] not null default '{vi}',
  cover text check (cover is null or cover ~ '^(https://|[a-z0-9][a-z0-9/_.-]{0,200}$)'),
  status text not null default 'draft' check (status in ('draft','ai_review','awaiting_admin','needs_info','approved','rejected','suspended')),
  risk text check (risk in ('low','medium','high')),
  ai_summary text, ai_flags jsonb not null default '[]',
  admin_note text check (char_length(admin_note) <= 1000),
  reviewed_by uuid references public.profiles(id), reviewed_at timestamptz, submitted_at timestamptz,
  contract_signed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index providers_owner_idx on public.providers(owner_id);
create index providers_live_idx on public.providers(sector) where status = 'approved' and contract_signed_at is not null;

create or replace function public.owns_provider(p_provider uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from providers where id = p_provider and owner_id = auth.uid())
$$;
create or replace function public.provider_live(p_provider uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from providers where id = p_provider and status = 'approved' and contract_signed_at is not null)
$$;

-- Giấy tờ nằm trong bucket riêng tư provider-docs, thư mục đầu là id chủ gian hàng (supabase/storage-services.sql).
create table public.provider_documents (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  kind text not null check (kind in ('business_license','id_card','security_cert','food_safety','travel_license','guide_card','photos','other')),
  path text not null check (path ~ '^[0-9a-f-]{36}/[A-Za-z0-9/_.-]{1,200}$'),
  status text not null default 'pending' check (status in ('pending','ok','bad')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index provider_documents_provider_idx on public.provider_documents(provider_id);

create table public.provider_contracts (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete restrict,
  number text not null unique,
  terms_version text not null,
  party_a jsonb not null, party_b jsonb not null,
  fee_bp int not null check (fee_bp between 0 and 5000),
  body_hash text not null check (body_hash ~ '^[0-9a-f]{64}$'),
  signer_name text not null check (char_length(trim(signer_name)) between 2 and 120),
  signer_user uuid not null references public.profiles(id),
  signed_at timestamptz not null default now()
);
create index provider_contracts_provider_idx on public.provider_contracts(provider_id, signed_at desc);

create table public.service_listings (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  price_vnd bigint not null check (price_vnd between 0 and 1000000000),
  unit text not null default 'person' check (unit in ('night','person','portion','ticket','trip','hour','package')),
  capacity int not null default 2 check (capacity between 1 and 200),
  photo text check (photo is null or photo ~ '^(https://|[a-z0-9][a-z0-9/_.-]{0,200}$)'),
  active boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now()
);
create index service_listings_provider_idx on public.service_listings(provider_id, sort);

-- ===== Đặt chỗ =====
create sequence public.service_booking_seq;
create table public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('ML-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' || lpad((nextval('public.service_booking_seq') % 100000)::text, 5, '0')),
  listing_id uuid not null references public.service_listings(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  guest_id uuid not null references public.profiles(id) on delete restrict,
  starts_on date not null, ends_on date, slot text check (slot is null or slot ~ '^[0-2][0-9]:[0-5][0-9]$'),
  guests int not null default 1 check (guests between 1 and 200),
  unit_price bigint not null, amount_vnd bigint not null check (amount_vnd >= 0), fee_bp int not null,
  pay_method text not null default 'on_site' check (pay_method in ('on_site','platform')),
  pay_status text not null default 'unpaid' check (pay_status in ('unpaid','paid','refunded')),
  note text check (char_length(note) <= 300),
  status text not null default 'held' check (status in ('held','confirmed','declined','expired','cancelled','completed','no_show')),
  hold_until timestamptz not null, holds_used int not null default 1,
  created_at timestamptz not null default now(), responded_at timestamptz, completed_at timestamptz,
  cancelled_by text check (cancelled_by in ('guest','provider','staff')),
  check (ends_on is null or ends_on >= starts_on)
);
create index service_bookings_guest_idx on public.service_bookings(guest_id, created_at desc);
create index service_bookings_provider_idx on public.service_bookings(provider_id, created_at desc);
create index service_bookings_held_idx on public.service_bookings(hold_until) where status = 'held';

create or replace function public.booking_party(p_booking uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from service_bookings b join providers p on p.id = b.provider_id
                 where b.id = p_booking and (b.guest_id = auth.uid() or p.owner_id = auth.uid()))
$$;

create table public.booking_messages (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.service_bookings(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index booking_messages_booking_idx on public.booking_messages(booking_id, id);

-- ===== Yêu cầu của khách và báo giá của đối tác =====
create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.profiles(id) on delete cascade,
  sector text not null references public.service_sectors(code),
  area text not null check (char_length(trim(area)) between 2 and 120),
  starts_on date not null, ends_on date, guests int not null default 1 check (guests between 1 and 200),
  budget text check (char_length(budget) <= 60), note text check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open','closed')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on)
);
create index service_requests_open_idx on public.service_requests(sector, expires_at) where status = 'open';

create table public.service_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  listing_id uuid references public.service_listings(id) on delete set null,
  price_vnd bigint not null check (price_vnd between 0 and 1000000000),
  note text check (char_length(note) <= 500),
  status text not null default 'sent' check (status in ('sent','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (request_id, provider_id)
);

-- ===== Đánh giá, báo cáo chất lượng, phản hồi =====
create table public.service_reviews (
  booking_id uuid primary key references public.service_bookings(id) on delete cascade,
  guest_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  quality text not null default 'good' check (quality in ('good','issue')),
  body text check (char_length(body) <= 1000),
  provider_reply text check (char_length(provider_reply) <= 1000), replied_at timestamptz,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index service_reviews_provider_idx on public.service_reviews(provider_id, created_at desc);

create table public.service_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid references public.providers(id) on delete cascade,
  kind text not null check (kind in ('platform','settlement','quality','app')),
  ref text check (char_length(ref) <= 80),
  body text not null check (char_length(trim(body)) between 3 and 2000),
  status text not null default 'open' check (status in ('open','answered','closed')),
  staff_reply text check (char_length(staff_reply) <= 2000), answered_by uuid references public.profiles(id), answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index service_feedback_open_idx on public.service_feedback(created_at) where status = 'open';

-- ===== Đối soát hằng tháng =====
-- net_vnd > 0: đối tác trả cho nền tảng (phí của các đơn trả tại chỗ trừ phần nền tảng đang giữ hộ).
create table public.service_settlements (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete restrict,
  month date not null check (extract(day from month) = 1),
  bookings int not null default 0,
  onsite_gross bigint not null default 0, onsite_fee bigint not null default 0,
  platform_gross bigint not null default 0, platform_fee bigint not null default 0,
  net_vnd bigint not null default 0,
  status text not null default 'sent' check (status in ('sent','confirmed','disputed','paid')),
  check_result jsonb, checked_at timestamptz,
  provider_note text check (char_length(provider_note) <= 1000), responded_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider_id, month)
);

-- ===== Quyền đọc (ghi qua hàm) =====
alter table public.platform_company enable row level security;
alter table public.service_sectors enable row level security;
alter table public.service_hold_rules enable row level security;
alter table public.home_blocks enable row level security;
alter table public.providers enable row level security;
alter table public.provider_documents enable row level security;
alter table public.provider_contracts enable row level security;
alter table public.service_listings enable row level security;
alter table public.service_bookings enable row level security;
alter table public.booking_messages enable row level security;
alter table public.service_requests enable row level security;
alter table public.service_offers enable row level security;
alter table public.service_reviews enable row level security;
alter table public.service_feedback enable row level security;
alter table public.service_settlements enable row level security;

create policy company_read on public.platform_company for select to authenticated using (true);
create policy sectors_read on public.service_sectors for select to authenticated using (active or is_service_staff());
create policy hold_read on public.service_hold_rules for select to authenticated using (true);
create policy home_blocks_read on public.home_blocks for select to authenticated
  using ((active and starts_on <= current_date and (ends_on is null or ends_on >= current_date)) or is_admin());
-- Bảng providers có cột nội bộ (kết quả AI, ghi chú duyệt): chỉ chủ gian hàng và người duyệt đọc trực tiếp.
-- Khách xem gian hàng qua hàm service_explore và service_provider_public.
create policy providers_read on public.providers for select to authenticated using (owner_id = auth.uid() or is_service_staff() or is_finance());
create policy provider_docs_read on public.provider_documents for select to authenticated using (owns_provider(provider_id) or is_service_staff());
create policy provider_contracts_read on public.provider_contracts for select to authenticated using (owns_provider(provider_id) or is_service_staff() or is_finance());
create policy listings_read on public.service_listings for select to authenticated
  using ((active and provider_live(provider_id) and services_open()) or owns_provider(provider_id) or is_service_staff());
create policy bookings_read on public.service_bookings for select to authenticated
  using (guest_id = auth.uid() or owns_provider(provider_id) or is_service_staff() or is_finance());
create policy booking_messages_read on public.booking_messages for select to authenticated using (booking_party(booking_id) or is_service_staff());
create policy requests_read on public.service_requests for select to authenticated
  using (guest_id = auth.uid() or is_service_staff()
    or (status = 'open' and expires_at > now() and exists (select 1 from providers p where p.owner_id = auth.uid() and p.sector = service_requests.sector
                                                          and p.status = 'approved' and p.contract_signed_at is not null)));
create policy offers_read on public.service_offers for select to authenticated
  using (owns_provider(provider_id) or is_service_staff() or exists (select 1 from service_requests r where r.id = request_id and r.guest_id = auth.uid()));
create policy reviews_read on public.service_reviews for select to authenticated
  using ((not hidden and services_open()) or guest_id = auth.uid() or owns_provider(provider_id) or is_service_staff());
create policy feedback_read on public.service_feedback for select to authenticated
  using (user_id = auth.uid() or (provider_id is not null and owns_provider(provider_id)) or is_service_staff() or is_finance());
create policy settlements_read on public.service_settlements for select to authenticated using (owns_provider(provider_id) or is_finance());

do $$
declare t text;
begin
  foreach t in array array['platform_company','service_sectors','service_hold_rules','home_blocks','providers','provider_documents','provider_contracts',
    'service_listings','service_bookings','booking_messages','service_requests','service_offers','service_reviews','service_feedback','service_settlements'] loop
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end $$;
revoke all on sequence public.service_booking_seq from anon, authenticated;

-- ===== Thông báo đẩy =====
-- Gửi ngay: tạo Database Webhook trên bảng notification_outbox (INSERT) gọi hàm send-push, xem docs/dich-vu.md.
create or replace function public.notify_user(p_user uuid, p_kind text, p_ref text) returns void
language sql security definer set search_path = public as $$
  insert into notification_outbox(user_id, kind, ref) values (p_user, p_kind, p_ref)
$$;

create or replace function public.enqueue_service_notifications() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if tg_table_name = 'service_bookings' then
    select owner_id into v_owner from providers where id = new.provider_id;
    if tg_op = 'INSERT' then
      perform notify_user(v_owner, 'svc_booking', new.id::text);
    elsif new.status is distinct from old.status then
      if new.status = 'held' and old.status = 'expired' then perform notify_user(v_owner, 'svc_rebook', new.id::text);
      elsif new.status = 'confirmed' then perform notify_user(new.guest_id, 'svc_confirmed', new.id::text);
      elsif new.status = 'declined' then perform notify_user(new.guest_id, 'svc_declined', new.id::text);
      elsif new.status = 'expired' then perform notify_user(new.guest_id, 'svc_expired', new.id::text);
      elsif new.status = 'cancelled' and new.cancelled_by = 'guest' then perform notify_user(v_owner, 'svc_cancelled', new.id::text);
      elsif new.status = 'cancelled' then perform notify_user(new.guest_id, 'svc_cancelled', new.id::text);
      elsif new.status = 'completed' then perform notify_user(new.guest_id, 'svc_review', new.id::text);
      end if;
    end if;
  elsif tg_table_name = 'service_requests' then
    insert into notification_outbox(user_id, kind, ref)
      select distinct p.owner_id, 'svc_request', new.id::text from providers p
      where p.sector = new.sector and p.status = 'approved' and p.contract_signed_at is not null and p.owner_id <> new.guest_id;
  elsif tg_table_name = 'service_offers' then
    perform notify_user((select guest_id from service_requests where id = new.request_id), 'svc_offer', new.request_id::text);
  elsif tg_table_name = 'providers' then
    if new.status is distinct from old.status and new.status in ('approved','needs_info','rejected','suspended') then
      perform notify_user(new.owner_id, 'svc_provider', new.status);
    end if;
  elsif tg_table_name = 'service_settlements' then
    if tg_op = 'INSERT' then perform notify_user((select owner_id from providers where id = new.provider_id), 'svc_settlement', new.id::text); end if;
  elsif tg_table_name = 'service_feedback' then
    if new.status = 'answered' and old.status is distinct from 'answered' then perform notify_user(new.user_id, 'svc_feedback', new.id::text); end if;
  elsif tg_table_name = 'booking_messages' then
    insert into notification_outbox(user_id, kind, ref)
      select u, 'svc_booking_message', new.booking_id::text from (
        select b.guest_id u from service_bookings b where b.id = new.booking_id
        union select p.owner_id from service_bookings b join providers p on p.id = b.provider_id where b.id = new.booking_id) x
      where u <> new.sender_id
        and not exists (select 1 from notification_outbox o where o.user_id = x.u and o.kind = 'svc_booking_message'
                        and o.ref = new.booking_id::text and o.created_at > now() - interval '5 minutes');
  end if;
  return new;
end $$;
create trigger notify_service_booking after insert or update on public.service_bookings for each row execute function public.enqueue_service_notifications();
create trigger notify_service_request after insert on public.service_requests for each row execute function public.enqueue_service_notifications();
create trigger notify_service_offer after insert on public.service_offers for each row execute function public.enqueue_service_notifications();
create trigger notify_provider_status after update on public.providers for each row execute function public.enqueue_service_notifications();
create trigger notify_settlement after insert on public.service_settlements for each row execute function public.enqueue_service_notifications();
create trigger notify_feedback after update on public.service_feedback for each row execute function public.enqueue_service_notifications();
create trigger notify_booking_message after insert on public.booking_messages for each row execute function public.enqueue_service_notifications();

-- ===== Cấu hình cho app =====
create or replace function public.service_config() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'enabled', services_open(),
    'payments_in_app', flag('payments_in_app'),
    'fee_bp', setting('service_fee_bp'),
    'rehold_max', setting('service_rehold_max'),
    'is_staff', is_service_staff(), 'is_finance', is_finance(),
    'sectors', coalesce((select jsonb_agg(jsonb_build_object('code', s.code, 'vi', s.name_vi, 'en', s.name_en, 'color', s.color, 'letter', s.letter,
                          'docs', s.required_docs, 'hold', coalesce(h.hold_seconds, 120)) order by s.sort)
                         from service_sectors s left join service_hold_rules h on h.sector = s.code where s.active), '[]'),
    'company', (select to_jsonb(c) - 'id' - 'updated_at' from platform_company c),
    'my_providers', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', trade_name, 'status', status, 'signed', contract_signed_at is not null) order by created_at)
                              from providers where owner_id = auth.uid()), '[]'))
$$;

-- Gian hàng đang mở, kèm giá thấp nhất và điểm đánh giá.
create or replace function public.service_explore(p_sector text default null, p_q text default null)
returns table(id uuid, trade_name text, sector text, address text, lat double precision, lng double precision, cover text,
              description text, min_price bigint, unit text, rating numeric, reviews int)
language sql stable security definer set search_path = public as $$
  select p.id, p.trade_name, p.sector, p.address, p.lat, p.lng, p.cover, left(p.description, 200),
    (select min(l.price_vnd) from service_listings l where l.provider_id = p.id and l.active),
    (select l.unit from service_listings l where l.provider_id = p.id and l.active order by l.price_vnd limit 1),
    (select round(avg(r.rating)::numeric, 1) from service_reviews r where r.provider_id = p.id and not r.hidden),
    (select count(*)::int from service_reviews r where r.provider_id = p.id and not r.hidden)
  from providers p
  where services_open() and p.status = 'approved' and p.contract_signed_at is not null
    and (p_sector is null or p.sector = p_sector)
    and (p_q is null or p.trade_name ilike '%' || p_q || '%' or p.address ilike '%' || p_q || '%' or p.description ilike '%' || p_q || '%')
  order by p.trade_name limit 300
$$;

create or replace function public.service_provider_public(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v providers; v_out jsonb;
begin
  select * into v from providers where id = p_id;
  if v.id is null or not (services_open() and v.status = 'approved' and v.contract_signed_at is not null) and v.owner_id is distinct from auth.uid() and not is_service_staff() then
    raise exception 'not_found';
  end if;
  select jsonb_build_object('id', v.id, 'trade_name', v.trade_name, 'sector', v.sector, 'address', v.address, 'lat', v.lat, 'lng', v.lng,
    'cover', v.cover, 'description', v.description, 'languages', v.languages, 'phone', v.phone, 'verified', v.status = 'approved',
    'listings', coalesce((select jsonb_agg(to_jsonb(l) - 'provider_id' - 'created_at' order by l.sort, l.price_vnd) from service_listings l where l.provider_id = v.id and l.active), '[]'),
    'rating', (select round(avg(r.rating)::numeric, 1) from service_reviews r where r.provider_id = v.id and not r.hidden),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('rating', r.rating, 'body', r.body, 'reply', r.provider_reply, 'at', r.created_at) order by r.created_at desc)
                         from (select * from service_reviews where provider_id = v.id and not hidden order by created_at desc limit 20) r), '[]'))
  into v_out;
  return v_out;
end $$;

-- ===== Đối tác: khai báo, giấy tờ, gửi duyệt =====
create or replace function public.save_provider(p_id uuid, p_entity text, p_legal text, p_trade text, p_tax text, p_sector text,
  p_address text, p_lat double precision, p_lng double precision, p_phone text, p_email text, p_description text, p_languages text[], p_cover text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid; v_status text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not is_verified() then raise exception 'verification_required'; end if;
  if p_entity in ('company','household') and (p_tax is null or p_tax = '') then raise exception 'tax_code_required'; end if;
  if p_id is null then
    if (select count(*) from providers where owner_id = auth.uid()) >= 5 then raise exception 'too_many_providers'; end if;
    insert into providers(owner_id, entity_type, legal_name, trade_name, tax_code, sector, address, lat, lng, phone, email, description, languages, cover)
    values (auth.uid(), p_entity, trim(p_legal), trim(p_trade), nullif(trim(p_tax), ''), p_sector, coalesce(p_address, ''), p_lat, p_lng,
            nullif(trim(p_phone), ''), nullif(trim(p_email), ''), coalesce(p_description, ''), coalesce(p_languages, '{vi}'), nullif(p_cover, ''))
    returning id into v;
  else
    select status into v_status from providers where id = p_id and owner_id = auth.uid();
    if v_status is null then raise exception 'not_found'; end if;
    -- Sau khi đã duyệt, đổi tên pháp lý, mã số thuế hay ngành phải duyệt lại; mô tả, ảnh, điện thoại đổi tự do.
    if v_status = 'approved' and exists (select 1 from providers where id = p_id and (legal_name <> trim(p_legal) or tax_code is distinct from nullif(trim(p_tax), '') or sector <> p_sector or entity_type <> p_entity)) then
      raise exception 'legal_change_needs_review';
    end if;
    if v_status in ('ai_review','awaiting_admin') then raise exception 'under_review'; end if;
    update providers set entity_type = p_entity, legal_name = trim(p_legal), trade_name = trim(p_trade), tax_code = nullif(trim(p_tax), ''), sector = p_sector,
      address = coalesce(p_address, ''), lat = p_lat, lng = p_lng, phone = nullif(trim(p_phone), ''), email = nullif(trim(p_email), ''),
      description = coalesce(p_description, ''), languages = coalesce(p_languages, '{vi}'), cover = nullif(p_cover, ''), updated_at = now()
    where id = p_id;
    v := p_id;
  end if;
  return v;
end $$;

create or replace function public.add_provider_document(p_provider uuid, p_kind text, p_path text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if not owns_provider(p_provider) then raise exception 'forbidden'; end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text then raise exception 'bad_path'; end if;
  if (select status from providers where id = p_provider) in ('ai_review','awaiting_admin') then raise exception 'under_review'; end if;
  if (select count(*) from provider_documents where provider_id = p_provider) >= 30 then raise exception 'too_many_documents'; end if;
  insert into provider_documents(provider_id, kind, path) values (p_provider, p_kind, p_path) returning id into v;
  return v;
end $$;

create or replace function public.remove_provider_document(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v provider_documents;
begin
  select * into v from provider_documents where id = p_id;
  if v.id is null or not owns_provider(v.provider_id) then raise exception 'forbidden'; end if;
  if (select status from providers where id = v.provider_id) in ('ai_review','awaiting_admin','approved') then raise exception 'under_review'; end if;
  delete from provider_documents where id = p_id;
  return v.path;
end $$;

-- Gửi duyệt: thiếu giấy tờ bắt buộc của ngành thì báo lỗi. Sau đó hàm verify-provider-ai (Database Webhook) sơ duyệt rồi chuyển Admin.
create or replace function public.submit_provider(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v providers; v_missing text[];
begin
  select * into v from providers where id = p_id and owner_id = auth.uid();
  if v.id is null then raise exception 'not_found'; end if;
  if v.status not in ('draft','needs_info','rejected') then raise exception 'bad_state'; end if;
  select array_agg(k) into v_missing from unnest((select required_docs from service_sectors where code = v.sector)) k
  where not exists (select 1 from provider_documents d where d.provider_id = p_id and d.kind = k and d.status <> 'bad');
  if v_missing is not null then raise exception 'missing_documents:%', array_to_string(v_missing, ','); end if;
  if v.lat is null or v.lng is null then raise exception 'location_required'; end if;
  update providers set status = 'ai_review', submitted_at = now(), risk = null, ai_summary = null, ai_flags = '[]', updated_at = now() where id = p_id;
  return 'ai_review';
end $$;

create or replace function public.record_provider_ai_review(p_id uuid, p_risk text, p_summary text, p_flags jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  update providers set risk = p_risk, ai_summary = left(p_summary, 2000), ai_flags = coalesce(p_flags, '[]'), status = 'awaiting_admin', updated_at = now()
  where id = p_id and status = 'ai_review';
end $$;

create or replace function public.provider_review_queue()
returns table(id uuid, trade_name text, legal_name text, entity_type text, tax_code text, sector text, address text, lat double precision, lng double precision,
              status text, risk text, ai_summary text, ai_flags jsonb, submitted_at timestamptz, owner_name text, documents jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_service_staff() then raise exception 'forbidden'; end if;
  return query select p.id, p.trade_name, p.legal_name, p.entity_type, p.tax_code, p.sector, p.address, p.lat, p.lng, p.status, p.risk, p.ai_summary, p.ai_flags, p.submitted_at,
    pr.display_name,
    coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'path', d.path, 'status', d.status, 'note', d.note) order by d.created_at) from provider_documents d where d.provider_id = p.id), '[]')
  from providers p join profiles pr on pr.id = p.owner_id
  where p.status in ('ai_review','awaiting_admin','needs_info','approved','suspended')
  order by case p.status when 'awaiting_admin' then 0 when 'ai_review' then 1 when 'needs_info' then 2 else 3 end,
           case p.risk when 'high' then 0 when 'medium' then 1 else 2 end, p.submitted_at nulls last
  limit 300;
end $$;

create or replace function public.set_document_status(p_id uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_service_staff() then raise exception 'forbidden'; end if;
  update provider_documents set status = p_status, note = p_note where id = p_id;
end $$;

create or replace function public.review_provider(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v providers;
begin
  if not is_service_staff() then raise exception 'forbidden'; end if;
  if p_decision not in ('approved','needs_info','rejected','suspended') then raise exception 'bad_decision'; end if;
  select * into v from providers where id = p_id;
  if v.id is null then raise exception 'not_found'; end if;
  if v.owner_id = auth.uid() then raise exception 'own_provider'; end if;
  if p_decision = 'approved' and v.risk = 'high' and coalesce(trim(p_note), '') = '' then raise exception 'note_required_for_high_risk'; end if;
  update providers set status = p_decision, admin_note = p_note, reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now() where id = p_id;
  perform audit('provider.review', 'providers', p_id::text, jsonb_build_object('decision', p_decision, 'risk', v.risk, 'note', p_note));
end $$;

-- ===== Hợp đồng điện tử =====
create or replace function public.provider_contract_draft(p_provider uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v providers;
begin
  select * into v from providers where id = p_provider;
  if v.id is null or (v.owner_id <> auth.uid() and not is_service_staff()) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'number', 'ML-DT-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY') || '-' || upper(substr(replace(v.id::text, '-', ''), 1, 6)),
    'terms_version', 'dv-2027-01',
    'party_a', (select to_jsonb(c) - 'id' - 'updated_at' from platform_company c),
    'party_b', jsonb_build_object('legal_name', v.legal_name, 'trade_name', v.trade_name, 'entity_type', v.entity_type, 'tax_code', v.tax_code,
                                  'address', v.address, 'phone', v.phone, 'email', v.email, 'sector', v.sector),
    'fee_bp', setting('service_fee_bp'),
    'status', v.status, 'signed_at', v.contract_signed_at,
    'signed', (select to_jsonb(k) from (select number, signer_name, signed_at, body_hash, fee_bp from provider_contracts where provider_id = v.id order by signed_at desc limit 1) k));
end $$;

-- body_hash: SHA-256 của toàn văn hợp đồng mà đối tác đã xem (app tính), để đối chiếu bản PDF về sau.
create or replace function public.sign_provider_contract(p_provider uuid, p_signer text, p_body_hash text) returns text
language plpgsql security definer set search_path = public as $$
declare v providers; d jsonb; v_number text;
begin
  select * into v from providers where id = p_provider and owner_id = auth.uid();
  if v.id is null then raise exception 'not_found'; end if;
  if v.status <> 'approved' then raise exception 'not_approved'; end if;
  d := provider_contract_draft(p_provider);
  v_number := d->>'number';
  if exists (select 1 from provider_contracts where number = v_number) then
    v_number := v_number || '-' || (select count(*) + 1 from provider_contracts where provider_id = p_provider);
  end if;
  insert into provider_contracts(provider_id, number, terms_version, party_a, party_b, fee_bp, body_hash, signer_name, signer_user)
  values (p_provider, v_number, d->>'terms_version', d->'party_a', d->'party_b', (d->>'fee_bp')::int, lower(p_body_hash), trim(p_signer), auth.uid());
  update providers set contract_signed_at = now(), updated_at = now() where id = p_provider;
  perform audit('provider.contract_signed', 'providers', p_provider::text, jsonb_build_object('number', v_number, 'hash', p_body_hash));
  return v_number;
end $$;

-- ===== Dịch vụ của gian hàng =====
create or replace function public.save_listing(p_id uuid, p_provider uuid, p_title text, p_description text, p_price bigint, p_unit text,
  p_capacity int, p_photo text, p_active boolean, p_sort int) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if not owns_provider(p_provider) then raise exception 'forbidden'; end if;
  if p_id is null then
    if (select count(*) from service_listings where provider_id = p_provider) >= 50 then raise exception 'too_many_listings'; end if;
    insert into service_listings(provider_id, title, description, price_vnd, unit, capacity, photo, active, sort)
    values (p_provider, trim(p_title), coalesce(p_description, ''), p_price, p_unit, coalesce(p_capacity, 2), nullif(p_photo, ''), coalesce(p_active, true), coalesce(p_sort, 0))
    returning id into v;
  else
    update service_listings set title = trim(p_title), description = coalesce(p_description, ''), price_vnd = p_price, unit = p_unit,
      capacity = coalesce(p_capacity, capacity), photo = nullif(p_photo, ''), active = coalesce(p_active, active), sort = coalesce(p_sort, sort)
    where id = p_id and provider_id = p_provider returning id into v;
    if v is null then raise exception 'not_found'; end if;
  end if;
  return v;
end $$;

-- ===== Đặt chỗ: giữ chỗ ngắn, đối tác xác nhận ngay =====
create or replace function public.booking_amount(p_unit text, p_price bigint, p_starts date, p_ends date, p_guests int) returns bigint
language sql immutable as $$
  select p_price
    * (case when p_unit = 'night' then greatest(coalesce(p_ends - p_starts, 1), 1) else 1 end)
    * (case when p_unit in ('person','portion','ticket') then greatest(p_guests, 1) else 1 end)
$$;

create or replace function public.hold_seconds_for(p_provider uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select h.hold_seconds from providers p join service_hold_rules h on h.sector = p.sector where p.id = p_provider), 120)
$$;

create or replace function public.create_booking(p_listing uuid, p_starts date, p_ends date, p_slot text, p_guests int, p_pay text, p_note text)
returns uuid language plpgsql security definer set search_path = public as $$
declare l service_listings; p providers; v uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not services_open() then raise exception 'services_closed'; end if;
  select * into l from service_listings where id = p_listing and active;
  if l.id is null then raise exception 'listing_not_found'; end if;
  select * into p from providers where id = l.provider_id;
  if p.status <> 'approved' or p.contract_signed_at is null then raise exception 'provider_not_open'; end if;
  if p.owner_id = auth.uid() then raise exception 'own_provider'; end if;
  if p_starts < (now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'date_in_past'; end if;
  if p_guests > l.capacity then raise exception 'over_capacity'; end if;
  if p_pay = 'platform' and not flag('payments_in_app') then raise exception 'payments_in_app_off'; end if;
  if p_pay not in ('on_site','platform') then raise exception 'bad_pay_method'; end if;
  if (select count(*) from service_bookings where guest_id = auth.uid() and status = 'held') >= 3 then raise exception 'too_many_holds'; end if;
  insert into service_bookings(listing_id, provider_id, guest_id, starts_on, ends_on, slot, guests, unit_price, amount_vnd, fee_bp, pay_method, note, hold_until)
  values (l.id, p.id, auth.uid(), p_starts, p_ends, nullif(p_slot, ''), p_guests, l.price_vnd, booking_amount(l.unit, l.price_vnd, p_starts, p_ends, p_guests),
          setting('service_fee_bp'), p_pay, nullif(trim(p_note), ''), now() + make_interval(secs => hold_seconds_for(p.id)))
  returning id into v;
  return v;
end $$;

-- Hết giờ giữ chỗ: chuyển sang "expired" và báo khách. Gọi từ app (khi đồng hồ về 0), từ send-push và maintenance.
create or replace function public.expire_service_holds() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update service_bookings set status = 'expired' where status = 'held' and hold_until < now();
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.booking_detail(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b service_bookings; v_out jsonb;
begin
  if not booking_party(p_id) and not is_service_staff() then raise exception 'not_found'; end if;
  update service_bookings set status = 'expired' where id = p_id and status = 'held' and hold_until < now();
  select * into b from service_bookings where id = p_id;
  select to_jsonb(b) || jsonb_build_object(
      'now', now(),
      'listing', (select jsonb_build_object('title', l.title, 'unit', l.unit, 'photo', l.photo) from service_listings l where l.id = b.listing_id),
      'provider', (select jsonb_build_object('id', p.id, 'trade_name', p.trade_name, 'sector', p.sector, 'address', p.address, 'lat', p.lat, 'lng', p.lng, 'phone', case when b.status in ('confirmed','completed') then p.phone end) from providers p where p.id = b.provider_id),
      'guest_name', (select display_name from profiles where id = b.guest_id),
      'i_am', case when b.guest_id = auth.uid() then 'guest' else 'provider' end,
      'can_rehold', b.status = 'expired' and b.holds_used <= setting('service_rehold_max') and b.hold_until > now() - make_interval(mins => setting('service_rehold_window_min')),
      'review', (select to_jsonb(r) from service_reviews r where r.booking_id = b.id))
  into v_out;
  return v_out;
end $$;

create or replace function public.respond_booking(p_id uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = public as $$
declare b service_bookings;
begin
  select * into b from service_bookings where id = p_id for update;
  if b.id is null or not owns_provider(b.provider_id) then raise exception 'not_found'; end if;
  if b.status <> 'held' then raise exception 'not_held'; end if;
  if b.hold_until < now() then
    update service_bookings set status = 'expired' where id = p_id;
    raise exception 'hold_expired';
  end if;
  update service_bookings set status = case when p_accept then 'confirmed' else 'declined' end, responded_at = now() where id = p_id;
  return case when p_accept then 'confirmed' else 'declined' end;
end $$;

-- Không có đối tác nhận trong thời gian giữ: khách chọn "chờ thêm" (giữ lại một lượt, báo đối tác lần nữa) hoặc đặt chỗ khác.
create or replace function public.rehold_booking(p_id uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare b service_bookings; v timestamptz;
begin
  update service_bookings set status = 'expired' where id = p_id and status = 'held' and hold_until < now();
  select * into b from service_bookings where id = p_id and guest_id = auth.uid() for update;
  if b.id is null then raise exception 'not_found'; end if;
  if b.status <> 'expired' then raise exception 'bad_state'; end if;
  if b.holds_used > setting('service_rehold_max') then raise exception 'rehold_limit'; end if;
  if b.hold_until < now() - make_interval(mins => setting('service_rehold_window_min')) then raise exception 'rehold_window_passed'; end if;
  v := now() + make_interval(secs => hold_seconds_for(b.provider_id));
  update service_bookings set status = 'held', hold_until = v, holds_used = holds_used + 1 where id = p_id;
  return v;
end $$;

create or replace function public.cancel_booking(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b service_bookings; v_by text;
begin
  select * into b from service_bookings where id = p_id for update;
  if b.id is null then raise exception 'not_found'; end if;
  if b.guest_id = auth.uid() then v_by := 'guest';
  elsif owns_provider(b.provider_id) then v_by := 'provider';
  elsif is_service_staff() then v_by := 'staff';
  else raise exception 'not_found'; end if;
  if b.status not in ('held','confirmed','expired') then raise exception 'bad_state'; end if;
  update service_bookings set status = 'cancelled', cancelled_by = v_by where id = p_id;
end $$;

create or replace function public.complete_booking(p_id uuid, p_no_show boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare b service_bookings;
begin
  select * into b from service_bookings where id = p_id for update;
  if b.id is null or not owns_provider(b.provider_id) then raise exception 'not_found'; end if;
  if b.status <> 'confirmed' then raise exception 'bad_state'; end if;
  if b.starts_on > (now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'not_started'; end if;
  update service_bookings set status = case when p_no_show then 'no_show' else 'completed' end, completed_at = now() where id = p_id;
end $$;

create or replace function public.send_booking_message(p_booking uuid, p_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not booking_party(p_booking) then raise exception 'not_found'; end if;
  if (select count(*) from booking_messages where sender_id = auth.uid() and created_at > now() - interval '1 minute') >= 15 then raise exception 'rate_limited'; end if;
  insert into booking_messages(booking_id, sender_id, body) values (p_booking, auth.uid(), trim(p_body));
end $$;

create or replace function public.my_service_bookings() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'code', b.code, 'status', case when b.status = 'held' and b.hold_until < now() then 'expired' else b.status end,
    'starts_on', b.starts_on, 'ends_on', b.ends_on, 'slot', b.slot, 'guests', b.guests, 'amount_vnd', b.amount_vnd, 'pay_method', b.pay_method, 'hold_until', b.hold_until,
    'title', l.title, 'provider', p.trade_name, 'sector', p.sector, 'provider_id', p.id, 'role', case when b.guest_id = auth.uid() then 'guest' else 'provider' end,
    'guest_name', case when b.guest_id <> auth.uid() then pr.display_name end,
    'last_message', (select m.body from booking_messages m where m.booking_id = b.id order by m.id desc limit 1),
    'last_message_at', (select m.created_at from booking_messages m where m.booking_id = b.id order by m.id desc limit 1))
    order by b.created_at desc), '[]')
  from service_bookings b join service_listings l on l.id = b.listing_id join providers p on p.id = b.provider_id join profiles pr on pr.id = b.guest_id
  where b.guest_id = auth.uid() or p.owner_id = auth.uid()
$$;

-- ===== Yêu cầu và báo giá =====
create or replace function public.create_service_request(p_sector text, p_area text, p_starts date, p_ends date, p_guests int, p_budget text, p_note text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not services_open() then raise exception 'services_closed'; end if;
  if (select count(*) from service_requests where guest_id = auth.uid() and status = 'open' and expires_at > now()) >= 5 then raise exception 'too_many_requests'; end if;
  insert into service_requests(guest_id, sector, area, starts_on, ends_on, guests, budget, note, expires_at)
  values (auth.uid(), p_sector, trim(p_area), p_starts, p_ends, coalesce(p_guests, 1), nullif(trim(p_budget), ''), nullif(trim(p_note), ''),
          now() + make_interval(hours => setting('service_request_hours')))
  returning id into v;
  return v;
end $$;

create or replace function public.close_service_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update service_requests set status = 'closed' where id = p_id and guest_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
end $$;

create or replace function public.send_service_offer(p_request uuid, p_provider uuid, p_listing uuid, p_price bigint, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare r service_requests; v uuid;
begin
  if not owns_provider(p_provider) or not provider_live(p_provider) then raise exception 'forbidden'; end if;
  select * into r from service_requests where id = p_request;
  if r.id is null or r.status <> 'open' or r.expires_at < now() then raise exception 'request_closed'; end if;
  if r.sector <> (select sector from providers where id = p_provider) then raise exception 'sector_mismatch'; end if;
  if p_listing is not null and not exists (select 1 from service_listings where id = p_listing and provider_id = p_provider) then raise exception 'bad_listing'; end if;
  insert into service_offers(request_id, provider_id, listing_id, price_vnd, note) values (p_request, p_provider, p_listing, p_price, nullif(trim(p_note), ''))
  on conflict (request_id, provider_id) do update set listing_id = excluded.listing_id, price_vnd = excluded.price_vnd, note = excluded.note, status = 'sent', created_at = now()
  returning id into v;
  return v;
end $$;

create or replace function public.my_service_requests() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'sector', r.sector, 'area', r.area, 'starts_on', r.starts_on, 'ends_on', r.ends_on, 'guests', r.guests,
    'budget', r.budget, 'note', r.note, 'status', case when r.status = 'open' and r.expires_at < now() then 'closed' else r.status end, 'expires_at', r.expires_at,
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'provider_id', o.provider_id, 'provider', p.trade_name, 'listing_id', o.listing_id,
                          'price_vnd', o.price_vnd, 'note', o.note, 'status', o.status) order by o.price_vnd)
                        from service_offers o join providers p on p.id = o.provider_id where o.request_id = r.id), '[]'))
    order by r.created_at desc), '[]')
  from service_requests r where r.guest_id = auth.uid()
$$;

create or replace function public.provider_open_requests(p_provider uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not owns_provider(p_provider) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'area', r.area, 'starts_on', r.starts_on, 'ends_on', r.ends_on, 'guests', r.guests,
      'budget', r.budget, 'note', r.note, 'expires_at', r.expires_at,
      'my_offer', (select to_jsonb(o) - 'request_id' - 'provider_id' from service_offers o where o.request_id = r.id and o.provider_id = p_provider)) order by r.created_at desc)
    from service_requests r join providers p on p.id = p_provider
    where r.sector = p.sector and r.status = 'open' and r.expires_at > now() and r.guest_id <> auth.uid()), '[]');
end $$;

-- ===== Đánh giá và báo cáo chất lượng =====
create or replace function public.submit_service_review(p_booking uuid, p_rating int, p_quality text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare b service_bookings;
begin
  select * into b from service_bookings where id = p_booking and guest_id = auth.uid();
  if b.id is null then raise exception 'not_found'; end if;
  if b.status not in ('completed','no_show') then raise exception 'not_completed'; end if;
  if coalesce(b.completed_at, now()) < now() - interval '30 days' then raise exception 'review_window_passed'; end if;
  insert into service_reviews(booking_id, guest_id, provider_id, rating, quality, body) values (p_booking, auth.uid(), b.provider_id, p_rating, p_quality, nullif(trim(p_body), ''))
  on conflict (booking_id) do update set rating = excluded.rating, quality = excluded.quality, body = excluded.body;
  -- Báo cáo chất lượng cũng vào hàng chờ của người duyệt.
  if p_quality = 'issue' then
    insert into service_feedback(user_id, provider_id, kind, ref, body) values (auth.uid(), b.provider_id, 'quality', b.code, coalesce(nullif(trim(p_body), ''), 'Khách báo chất lượng dịch vụ có vấn đề.'));
    insert into notification_outbox(user_id, kind, ref) select distinct user_id, 'svc_feedback', b.code from user_roles where role in ('admin','service_reviewer');
  end if;
end $$;

create or replace function public.reply_service_review(p_booking uuid, p_reply text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update service_reviews set provider_reply = nullif(trim(p_reply), ''), replied_at = now() where booking_id = p_booking and owns_provider(provider_id);
  if not found then raise exception 'not_found'; end if;
end $$;

create or replace function public.provider_reviews(p_provider uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not owns_provider(p_provider) and not is_service_staff() then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('booking_id', r.booking_id, 'code', b.code, 'rating', r.rating, 'quality', r.quality, 'body', r.body,
      'reply', r.provider_reply, 'at', r.created_at) order by r.created_at desc)
    from service_reviews r join service_bookings b on b.id = r.booking_id where r.provider_id = p_provider), '[]');
end $$;

-- ===== Phản hồi của đối tác và khách gửi nền tảng =====
create or replace function public.send_service_feedback(p_provider uuid, p_kind text, p_ref text, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_provider is not null and not owns_provider(p_provider) then raise exception 'forbidden'; end if;
  if (select count(*) from service_feedback where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then raise exception 'rate_limited'; end if;
  insert into service_feedback(user_id, provider_id, kind, ref, body) values (auth.uid(), p_provider, p_kind, nullif(trim(p_ref), ''), trim(p_body)) returning id into v;
  insert into notification_outbox(user_id, kind, ref)
    select distinct user_id, 'svc_feedback', v::text from user_roles
    where role in ('admin','service_reviewer') or (p_kind = 'settlement' and role = 'finance');
  return v;
end $$;

create or replace function public.answer_service_feedback(p_id uuid, p_reply text, p_close boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (is_service_staff() or is_finance()) then raise exception 'forbidden'; end if;
  update service_feedback set staff_reply = trim(p_reply), answered_by = auth.uid(), answered_at = now(), status = case when p_close then 'closed' else 'answered' end where id = p_id;
  if not found then raise exception 'not_found'; end if;
end $$;

create or replace function public.service_feedback_queue() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (is_service_staff() or is_finance()) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'kind', f.kind, 'ref', f.ref, 'body', f.body, 'status', f.status, 'reply', f.staff_reply,
      'at', f.created_at, 'from', pr.display_name, 'provider', p.trade_name) order by f.status = 'open' desc, f.created_at desc)
    from (select * from service_feedback order by created_at desc limit 300) f join profiles pr on pr.id = f.user_id left join providers p on p.id = f.provider_id), '[]');
end $$;

-- ===== Đối soát =====
-- Lập bảng đối soát cho tháng (ngày đầu tháng, giờ Việt Nam) từ các đơn đã hoàn tất. Chạy lại được khi chưa có đối tác xác nhận.
create or replace function public.build_service_settlements(p_month date) returns int
language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  -- auth.uid() rỗng: gọi bằng service_role (cron); khách vô danh không có quyền gọi hàm này.
  if auth.uid() is not null and not is_finance() then raise exception 'forbidden'; end if;
  if extract(day from p_month) <> 1 then raise exception 'month_must_be_first_day'; end if;
  with lines as (
    select b.provider_id, b.pay_method, b.amount_vnd, round(b.amount_vnd * b.fee_bp / 10000.0)::bigint fee
    from service_bookings b
    where b.status = 'completed' and (b.completed_at at time zone 'Asia/Ho_Chi_Minh')::date >= p_month
      and (b.completed_at at time zone 'Asia/Ho_Chi_Minh')::date < (p_month + interval '1 month')::date
  ), agg as (
    select provider_id, count(*)::int n,
      coalesce(sum(amount_vnd) filter (where pay_method = 'on_site'), 0) og, coalesce(sum(fee) filter (where pay_method = 'on_site'), 0) ofee,
      coalesce(sum(amount_vnd) filter (where pay_method = 'platform'), 0) pg, coalesce(sum(fee) filter (where pay_method = 'platform'), 0) pfee
    from lines group by provider_id
  )
  insert into service_settlements(provider_id, month, bookings, onsite_gross, onsite_fee, platform_gross, platform_fee, net_vnd)
  select provider_id, p_month, n, og, ofee, pg, pfee, ofee - (pg - pfee) from agg
  on conflict (provider_id, month) do update set bookings = excluded.bookings, onsite_gross = excluded.onsite_gross, onsite_fee = excluded.onsite_fee,
    platform_gross = excluded.platform_gross, platform_fee = excluded.platform_fee, net_vnd = excluded.net_vnd, check_result = null, checked_at = null
  where service_settlements.status in ('sent','disputed');
  get diagnostics v_count = row_count;
  return v_count;
end $$;

create or replace function public.settlement_lines(p_settlement uuid)
returns table(code text, completed_on date, title text, pay_method text, amount_vnd bigint, fee_vnd bigint)
language plpgsql stable security definer set search_path = public as $$
declare s service_settlements;
begin
  select * into s from service_settlements where id = p_settlement;
  if s.id is null or not (owns_provider(s.provider_id) or is_finance()) then raise exception 'not_found'; end if;
  return query select b.code, (b.completed_at at time zone 'Asia/Ho_Chi_Minh')::date, l.title, b.pay_method, b.amount_vnd, round(b.amount_vnd * b.fee_bp / 10000.0)::bigint
  from service_bookings b join service_listings l on l.id = b.listing_id
  where b.provider_id = s.provider_id and b.status = 'completed'
    and (b.completed_at at time zone 'Asia/Ho_Chi_Minh')::date >= s.month and (b.completed_at at time zone 'Asia/Ho_Chi_Minh')::date < (s.month + interval '1 month')::date
  order by b.completed_at;
end $$;

-- Đối tác tự đối soát: gửi danh sách [{code, amount}] từ sổ của mình, máy chủ so với dữ liệu đặt chỗ.
create or replace function public.check_service_settlement(p_settlement uuid, p_lines jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s service_settlements; v jsonb;
begin
  select * into s from service_settlements where id = p_settlement;
  if s.id is null or not owns_provider(s.provider_id) then raise exception 'not_found'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) > 5000 then raise exception 'bad_lines'; end if;
  with mine as (
    select upper(trim(x->>'code')) code, nullif(regexp_replace(coalesce(x->>'amount', ''), '[^0-9]', '', 'g'), '')::bigint amount
    from jsonb_array_elements(p_lines) x where coalesce(trim(x->>'code'), '') <> ''
  ), server as (select code, amount_vnd from settlement_lines(p_settlement))
  select jsonb_build_object(
    'server_count', (select count(*) from server), 'file_count', (select count(*) from mine),
    'matched', (select count(*) from server s2 join mine m on m.code = s2.code and m.amount = s2.amount_vnd),
    'missing_in_file', coalesce((select jsonb_agg(s2.code) from server s2 where not exists (select 1 from mine m where m.code = s2.code)), '[]'),
    'missing_on_server', coalesce((select jsonb_agg(m.code) from mine m where not exists (select 1 from server s2 where s2.code = m.code)), '[]'),
    'amount_diff', coalesce((select jsonb_agg(jsonb_build_object('code', s2.code, 'server', s2.amount_vnd, 'file', m.amount))
                             from server s2 join mine m on m.code = s2.code where m.amount is distinct from s2.amount_vnd), '[]'))
  into v;
  update service_settlements set check_result = v, checked_at = now() where id = p_settlement;
  return v;
end $$;

create or replace function public.respond_service_settlement(p_settlement uuid, p_agree boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare s service_settlements;
begin
  select * into s from service_settlements where id = p_settlement;
  if s.id is null or not owns_provider(s.provider_id) then raise exception 'not_found'; end if;
  if s.status not in ('sent','disputed') then raise exception 'bad_state'; end if;
  if not p_agree and coalesce(trim(p_note), '') = '' then raise exception 'note_required'; end if;
  update service_settlements set status = case when p_agree then 'confirmed' else 'disputed' end, provider_note = nullif(trim(p_note), ''), responded_at = now() where id = p_settlement;
  if not p_agree then
    insert into notification_outbox(user_id, kind, ref) select distinct user_id, 'svc_feedback', p_settlement::text from user_roles where role in ('admin','finance');
  end if;
end $$;

create or replace function public.mark_settlement_paid(p_settlement uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_finance() then raise exception 'forbidden'; end if;
  update service_settlements set status = 'paid', paid_at = now() where id = p_settlement and status in ('confirmed','sent');
  if not found then raise exception 'bad_state'; end if;
  perform audit('settlement.paid', 'service_settlements', p_settlement::text, '{}');
end $$;

create or replace function public.provider_dashboard(p_provider uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not owns_provider(p_provider) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'provider', (select to_jsonb(p) - 'ai_summary' - 'ai_flags' - 'reviewed_by' from providers p where p.id = p_provider),
    'documents', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'path', d.path, 'status', d.status, 'note', d.note) order by d.created_at) from provider_documents d where d.provider_id = p_provider), '[]'),
    'listings', coalesce((select jsonb_agg(to_jsonb(l) order by l.sort, l.price_vnd) from service_listings l where l.provider_id = p_provider), '[]'),
    'held', (select count(*) from service_bookings where provider_id = p_provider and status = 'held' and hold_until > now()),
    'upcoming', (select count(*) from service_bookings where provider_id = p_provider and status = 'confirmed'),
    'settlements', coalesce((select jsonb_agg(to_jsonb(s) order by s.month desc) from service_settlements s where s.provider_id = p_provider), '[]'),
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'kind', f.kind, 'ref', f.ref, 'body', f.body, 'status', f.status, 'reply', f.staff_reply, 'at', f.created_at) order by f.created_at desc)
                          from service_feedback f where f.provider_id = p_provider and f.user_id = auth.uid()), '[]'));
end $$;

-- ===== Quyền gọi hàm =====
do $$
declare f text;
begin
  foreach f in array array['is_service_staff()', 'is_finance()', 'services_open()', 'owns_provider(uuid)', 'provider_live(uuid)', 'booking_party(uuid)',
    'service_config()', 'service_explore(text,text)', 'service_provider_public(uuid)',
    'save_provider(uuid,text,text,text,text,text,text,double precision,double precision,text,text,text,text[],text)',
    'add_provider_document(uuid,text,text)', 'remove_provider_document(uuid)', 'submit_provider(uuid)', 'provider_review_queue()', 'set_document_status(uuid,text,text)',
    'review_provider(uuid,text,text)', 'provider_contract_draft(uuid)', 'sign_provider_contract(uuid,text,text)',
    'save_listing(uuid,uuid,text,text,bigint,text,int,text,boolean,int)', 'create_booking(uuid,date,date,text,int,text,text)', 'booking_detail(uuid)',
    'respond_booking(uuid,boolean)', 'rehold_booking(uuid)', 'cancel_booking(uuid)', 'complete_booking(uuid,boolean)', 'send_booking_message(uuid,text)',
    'my_service_bookings()', 'create_service_request(text,text,date,date,int,text,text)', 'close_service_request(uuid)',
    'send_service_offer(uuid,uuid,uuid,bigint,text)', 'my_service_requests()', 'provider_open_requests(uuid)',
    'submit_service_review(uuid,int,text,text)', 'reply_service_review(uuid,text)', 'provider_reviews(uuid)',
    'send_service_feedback(uuid,text,text,text)', 'answer_service_feedback(uuid,text,boolean)', 'service_feedback_queue()',
    'build_service_settlements(date)', 'settlement_lines(uuid)', 'check_service_settlement(uuid,jsonb)', 'respond_service_settlement(uuid,boolean,text)',
    'mark_settlement_paid(uuid)', 'provider_dashboard(uuid)', 'expire_service_holds()', 'hold_seconds_for(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
  foreach f in array array['record_provider_ai_review(uuid,text,text,jsonb)', 'notify_user(uuid,text,text)', 'enqueue_service_notifications()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
grant execute on function public.booking_amount(text, bigint, date, date, int) to authenticated, service_role;
