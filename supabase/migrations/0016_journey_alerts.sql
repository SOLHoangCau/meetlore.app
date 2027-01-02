-- Bỏ thông báo dựa trên vị trí nền (geofence). Thay bằng hai cách không cần theo dõi vị trí khi app đóng:
-- 1. Thông báo buổi sáng theo hành trình: ngày nào du khách ở một Hub trong trip_plans, 8 giờ sáng MeetLore báo một lần.
-- 2. Quét mã QR tại Hub (meetlore.app/h/<slug>?qr=1): đánh dấu "đang có mặt" và báo cho người bản địa của Hub đó.
-- Bật/tắt dùng cột có sẵn notification_prefs.nearby_enabled (nay nghĩa là "thông báo theo hành trình và Hub").

alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check check (kind in (
  'message','intent','verification','urgent_report','notice','session',
  'svc_booking','svc_rebook','svc_confirmed','svc_declined','svc_expired','svc_cancelled','svc_request','svc_offer',
  'svc_provider','svc_settlement','svc_feedback','svc_review','svc_booking_message',
  'journey','hub_arrival'));

-- Bật/tắt thông báo theo hành trình và Hub.
create or replace function public.set_journey_alerts(p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into notification_prefs(user_id, nearby_enabled) values (auth.uid(), p_on)
  on conflict (user_id) do update set nearby_enabled = excluded.nearby_enabled;
end $$;

create or replace function public.journey_alerts_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select nearby_enabled from notification_prefs where user_id = auth.uid()), false)
$$;

-- "Tôi đang ở Hub": thêm nguồn (manual hoặc qr). Lần đầu có mặt trong 2 giờ thì báo người bản địa của Hub,
-- mỗi người tối đa một lần cho mỗi Hub trong 3 giờ, bỏ qua người đã chặn hoặc bị chặn.
drop function if exists public.set_presence(uuid, boolean);
create or replace function public.set_presence(p_hub uuid, p_on boolean, p_source text default 'manual') returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_until timestamptz := now() + interval '2 hours'; v_new boolean; v_slug text;
begin
  if not is_verified(auth.uid()) then raise exception 'verification_required'; end if;
  if not exists (select 1 from hubs where id = p_hub and status = 'active') then raise exception 'hub_not_active'; end if;
  if p_source not in ('manual','qr') then raise exception 'bad_source'; end if;
  if p_on then
    v_new := not exists (select 1 from hub_presence where hub_id = p_hub and user_id = auth.uid() and expires_at > now());
    insert into hub_presence values (p_hub, auth.uid(), v_until) on conflict (hub_id, user_id) do update set expires_at = v_until;
    insert into hub_checkins(hub_id, user_id, source) values (p_hub, auth.uid(), p_source);
    if v_new then
      select slug into v_slug from hubs where id = p_hub;
      insert into notification_outbox(user_id, kind, ref)
      select m.user_id, 'hub_arrival', v_slug
      from hub_members m
      join profiles pr on pr.id = m.user_id
      left join notification_prefs np on np.user_id = m.user_id
      where m.hub_id = p_hub and m.status = 'ready' and m.user_id <> auth.uid()
        and pr.account_status = 'active' and coalesce(np.nearby_enabled, false)
        and not (p_hub = any(coalesce(np.muted_hub_ids, '{}')))
        and not exists (select 1 from blocks b where (b.blocker_id = m.user_id and b.blocked_id = auth.uid()) or (b.blocker_id = auth.uid() and b.blocked_id = m.user_id))
        and not exists (select 1 from notification_outbox o where o.user_id = m.user_id and o.kind = 'hub_arrival' and o.ref = v_slug and o.created_at > now() - interval '3 hours')
      limit 50;
    end if;
    return v_until;
  end if;
  delete from hub_presence where hub_id = p_hub and user_id = auth.uid();
  return null;
end $$;

-- 8 giờ sáng (giờ Việt Nam) maintenance gọi hàm này: ai có hành trình đang ở một Hub hôm nay thì nhận một thông báo.
-- Mỗi người tối đa một thông báo "journey" mỗi ngày, dù có nhiều chặng trùng ngày.
create or replace function public.enqueue_journey_alerts() returns int
language plpgsql security definer set search_path = public as $$
declare n int; v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  insert into notification_outbox(user_id, kind, ref)
  select distinct on (tp.user_id) tp.user_id, 'journey', h.slug
  from trip_plans tp
  join hubs h on h.id = tp.hub_id and h.status = 'active'
  join profiles pr on pr.id = tp.user_id and pr.account_status = 'active'
  join notification_prefs np on np.user_id = tp.user_id and np.nearby_enabled
  where v_today between tp.starts_on and tp.ends_on
    and not (tp.hub_id = any(np.muted_hub_ids))
    and not exists (select 1 from notification_outbox o where o.user_id = tp.user_id and o.kind = 'journey'
                    and (o.created_at at time zone 'Asia/Ho_Chi_Minh')::date = v_today)
  order by tp.user_id, tp.starts_on;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.set_journey_alerts(boolean) from public, anon;
grant execute on function public.set_journey_alerts(boolean) to authenticated;
revoke all on function public.journey_alerts_on() from public, anon;
grant execute on function public.journey_alerts_on() to authenticated;
revoke all on function public.set_presence(uuid, boolean, text) from public, anon;
grant execute on function public.set_presence(uuid, boolean, text) to authenticated;
revoke all on function public.enqueue_journey_alerts() from public, anon, authenticated;
grant execute on function public.enqueue_journey_alerts() to service_role;
