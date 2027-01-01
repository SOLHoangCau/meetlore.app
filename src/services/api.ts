// Phần Dịch vụ: gọi các hàm trong supabase/migrations/0015_services.sql. Bản demo dùng dữ liệu mẫu trong bộ nhớ.
import { isDemo, rpc, supabase } from '../lib/supabase';

export type Sector = { code: string; vi: string; en: string; color: string; letter: string; docs: string[]; hold: number };
export type Company = { legal_name: string; address: string; tax_code: string; phone: string; email: string; representative: string | null };
export type MyProvider = { id: string; name: string; status: ProviderStatus; signed: boolean };
export type ServiceConfig = { enabled: boolean; payments_in_app: boolean; fee_bp: number; rehold_max: number; is_staff: boolean; is_finance: boolean; sectors: Sector[]; company: Company | null; my_providers: MyProvider[] };
export type ProviderStatus = 'draft' | 'ai_review' | 'awaiting_admin' | 'needs_info' | 'approved' | 'rejected' | 'suspended';
export type Unit = 'night' | 'person' | 'portion' | 'ticket' | 'trip' | 'hour' | 'package';
export type ShopCard = { id: string; trade_name: string; sector: string; address: string; lat: number | null; lng: number | null; cover: string | null; description: string; min_price: number | null; unit: Unit | null; rating: number | null; reviews: number };
export type Listing = { id: string; title: string; description: string; price_vnd: number; unit: Unit; capacity: number; photo: string | null; active: boolean; sort: number };
export type ShopDetail = { id: string; trade_name: string; sector: string; address: string; lat: number | null; lng: number | null; cover: string | null; description: string; languages: string[]; phone: string | null; verified: boolean; listings: Listing[]; rating: number | null; reviews: { rating: number; body: string | null; reply: string | null; at: string }[] };
export type BookingStatus = 'held' | 'confirmed' | 'declined' | 'expired' | 'cancelled' | 'completed' | 'no_show';
export type BookingRow = { id: string; code: string; status: BookingStatus; starts_on: string; ends_on: string | null; slot: string | null; guests: number; amount_vnd: number; pay_method: 'on_site' | 'platform'; hold_until: string; title: string; provider: string; sector: string; provider_id: string; role: 'guest' | 'provider'; guest_name: string | null; last_message: string | null; last_message_at: string | null };
export type BookingDetail = Omit<BookingRow, 'provider'> & { now: string; note: string | null; listing: { title: string; unit: Unit; photo: string | null }; provider: any; guest_name: string | null; i_am: 'guest' | 'provider'; can_rehold: boolean; review: { rating: number; quality: string; body: string | null; provider_reply: string | null } | null; holds_used: number };
export type RequestRow = { id: string; sector: string; area: string; starts_on: string; ends_on: string | null; guests: number; budget: string | null; note: string | null; status: 'open' | 'closed'; expires_at: string; offers: { id: string; provider_id: string; provider: string; listing_id: string | null; price_vnd: number; note: string | null; status: string }[] };
export type ProviderDoc = { id: string; kind: string; path: string; status: 'pending' | 'ok' | 'bad'; note: string | null };
export type Settlement = { id: string; month: string; bookings: number; onsite_gross: number; onsite_fee: number; platform_gross: number; platform_fee: number; net_vnd: number; status: 'sent' | 'confirmed' | 'disputed' | 'paid'; check_result: CheckResult | null; provider_note: string | null };
export type CheckResult = { server_count: number; file_count: number; matched: number; missing_in_file: string[]; missing_on_server: string[]; amount_diff: { code: string; server: number; file: number | null }[] };
export type FeedbackRow = { id: string; kind: string; ref: string | null; body: string; status: string; reply: string | null; at: string };
export type Dashboard = { provider: any; documents: ProviderDoc[]; listings: Listing[]; held: number; upcoming: number; settlements: Settlement[]; feedback: FeedbackRow[] };
export type HomeBlock = { id: string; kind: 'carousel' | 'sponsor' | 'activity'; sort: number; title_vi: string; title_en: string | null; subtitle_vi: string | null; subtitle_en: string | null; tag_vi: string | null; tag_en: string | null; image: string | null; link: string | null; sector: string | null };
export type SettlementLine = { code: string; completed_on: string; title: string; pay_method: string; amount_vnd: number; fee_vnd: number };

// ===== Dữ liệu mẫu cho bản demo =====
const SECTORS: Sector[] = [
  { code: 'stay', vi: 'Lưu trú', en: 'Stay', color: '#1D4ED8', letter: 'L', docs: ['business_license', 'id_card', 'security_cert', 'photos'], hold: 120 },
  { code: 'food', vi: 'Ăn uống', en: 'Food', color: '#F59E0B', letter: 'Ă', docs: ['business_license', 'id_card', 'food_safety', 'photos'], hold: 120 },
  { code: 'travel', vi: 'Lữ hành, vận chuyển', en: 'Travel & transport', color: '#6D28D9', letter: 'H', docs: ['business_license', 'id_card', 'travel_license', 'photos'], hold: 120 },
  { code: 'guide', vi: 'Dẫn tour', en: 'Tour guide', color: '#0F766E', letter: 'D', docs: ['id_card', 'guide_card', 'photos'], hold: 120 },
  { code: 'sight', vi: 'Tham quan', en: 'Sightseeing', color: '#BE123C', letter: 'T', docs: ['business_license', 'id_card', 'photos'], hold: 120 },
  { code: 'experience', vi: 'Trải nghiệm', en: 'Experiences', color: '#84CC16', letter: 'N', docs: ['business_license', 'id_card', 'photos'], hold: 120 },
  { code: 'other', vi: 'Khác', en: 'Other', color: '#6B7280', letter: 'K', docs: ['business_license', 'id_card', 'photos'], hold: 120 },
];
const COMPANY: Company = { legal_name: 'Công ty TNHH XD và TM Siêu Hà', address: '4/24 Đặng Tiến Đông, Phường Đống Đa, TP Hà Nội, Việt Nam', tax_code: '0101039719', phone: '024 38331155', email: 'meetloreapp@gmail.com', representative: null };
const demo = {
  shops: [
    { id: 'demo-stay', trade_name: 'Homestay mẫu Phố Cổ', sector: 'stay', address: 'Phố cổ Hà Nội', lat: 21.0335, lng: 105.8507, cover: null, description: 'Dữ liệu mẫu trong bản demo.', min_price: 650000, unit: 'night' as Unit, rating: 4.8, reviews: 12 },
    { id: 'demo-food', trade_name: 'Quán mẫu Hàng Buồm', sector: 'food', address: 'Hàng Buồm, Hà Nội', lat: 21.0368, lng: 105.8520, cover: null, description: 'Dữ liệu mẫu trong bản demo.', min_price: 85000, unit: 'portion' as Unit, rating: 4.6, reviews: 30 },
    { id: 'demo-guide', trade_name: 'Hướng dẫn viên mẫu', sector: 'guide', address: 'Hồ Hoàn Kiếm', lat: 21.0287, lng: 105.8524, cover: null, description: 'Dữ liệu mẫu trong bản demo.', min_price: 400000, unit: 'hour' as Unit, rating: null, reviews: 0 },
  ] as ShopCard[],
  bookings: [] as (BookingRow & { note: string | null; holds_used: number; can_rehold: boolean; unit: Unit })[],
  requests: [] as RequestRow[],
};
const demoListings = (shop: ShopCard): Listing[] => [{ id: `${shop.id}-1`, title: shop.sector === 'stay' ? 'Phòng đôi' : shop.sector === 'food' ? 'Suất ăn' : 'Dịch vụ chính', description: 'Mẫu', price_vnd: shop.min_price ?? 0, unit: shop.unit ?? 'person', capacity: 4, photo: null, active: true, sort: 0 }];

// ===== Cấu hình và trang Home =====
export async function loadConfig(): Promise<ServiceConfig> {
  if (isDemo) return { enabled: true, payments_in_app: false, fee_bp: 1000, rehold_max: 2, is_staff: true, is_finance: true, sectors: SECTORS, company: COMPANY, my_providers: [] };
  return rpc<ServiceConfig>('service_config');
}
export async function loadHomeBlocks(): Promise<HomeBlock[]> {
  if (isDemo || !supabase) return [];
  const { data, error } = await supabase.from('home_blocks').select('*').order('sort');
  if (error) throw new Error(error.message);
  return (data ?? []) as HomeBlock[];
}
/** Ảnh: đường dẫn https giữ nguyên; đường dẫn trong bucket thì ghép với bucket công khai (media cho khối Home, provider-media cho gian hàng). */
export function imageUrl(path: string | null | undefined, bucket: 'media' | 'provider-media' = 'provider-media'): string | null {
  if (!path) return null; if (/^https:\/\//.test(path)) return path;
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL; if (isDemo || !base) return null;
  return `${base.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/${path}`;
}

// ===== Khách =====
export async function explore(sector: string | null, q: string | null): Promise<ShopCard[]> {
  if (isDemo) return demo.shops.filter((x) => (!sector || x.sector === sector) && (!q || `${x.trade_name} ${x.address}`.toLowerCase().includes(q.toLowerCase())));
  return rpc<ShopCard[]>('service_explore', { p_sector: sector, p_q: q || null });
}
export async function shopDetail(id: string): Promise<ShopDetail> {
  if (isDemo) { const x = demo.shops.find((s) => s.id === id); if (!x) throw new Error('not_found'); return { ...x, languages: ['vi', 'en'], phone: null, verified: true, listings: demoListings(x), rating: x.rating, reviews: [] }; }
  return rpc<ShopDetail>('service_provider_public', { p_id: id });
}
export async function createBooking(p: { listing: string; starts: string; ends: string | null; slot: string | null; guests: number; pay: 'on_site' | 'platform'; note: string }): Promise<string> {
  if (isDemo) {
    const shop = demo.shops.find((s) => p.listing.startsWith(s.id)); if (!shop) throw new Error('listing_not_found'); const l = demoListings(shop)[0]; const id = `demo-b-${Date.now()}`;
    demo.bookings.unshift({ id, code: `ML-DEMO-${String(demo.bookings.length + 1).padStart(3, '0')}`, status: 'held', starts_on: p.starts, ends_on: p.ends, slot: p.slot, guests: p.guests, amount_vnd: l.price_vnd * Math.max(1, p.guests), pay_method: p.pay,
      hold_until: new Date(Date.now() + 120000).toISOString(), title: l.title, provider: shop.trade_name, sector: shop.sector, provider_id: shop.id, role: 'guest', guest_name: null, last_message: null, last_message_at: null,
      note: p.note || null, can_rehold: false, holds_used: 1, unit: l.unit });
    return id;
  }
  return rpc<string>('create_booking', { p_listing: p.listing, p_starts: p.starts, p_ends: p.ends || null, p_slot: p.slot || null, p_guests: p.guests, p_pay: p.pay, p_note: p.note || null });
}
export async function bookingDetail(id: string): Promise<BookingDetail> {
  if (isDemo) {
    const b = demo.bookings.find((x) => x.id === id); if (!b) throw new Error('not_found');
    if (b.status === 'held' && Date.parse(b.hold_until) < Date.now()) { b.status = 'expired'; b.can_rehold = b.holds_used <= 2; }
    return { ...b, now: new Date().toISOString(), provider: { id: b.provider_id, trade_name: b.provider, sector: b.sector }, listing: { title: b.title, unit: b.unit, photo: null }, i_am: 'guest', review: null };
  }
  return rpc<BookingDetail>('booking_detail', { p_id: id });
}
export async function myBookings(): Promise<BookingRow[]> { return isDemo ? demo.bookings : rpc<BookingRow[]>('my_service_bookings'); }
export async function respondBooking(id: string, accept: boolean) { return rpc<string>('respond_booking', { p_id: id, p_accept: accept }); }
export async function reholdBooking(id: string) {
  if (isDemo) { const b = demo.bookings.find((x) => x.id === id); if (b) { b.status = 'held'; b.holds_used++; b.hold_until = new Date(Date.now() + 120000).toISOString(); } return; }
  await rpc('rehold_booking', { p_id: id });
}
export async function cancelBooking(id: string) {
  if (isDemo) { const b = demo.bookings.find((x) => x.id === id); if (b) b.status = 'cancelled'; return; }
  await rpc('cancel_booking', { p_id: id });
}
export async function completeBooking(id: string, noShow: boolean) { await rpc('complete_booking', { p_id: id, p_no_show: noShow }); }
export async function bookingMessages(id: string): Promise<{ id: number; sender_id: string; body: string; created_at: string }[]> {
  if (isDemo || !supabase) return [];
  const { data, error } = await supabase.from('booking_messages').select('id,sender_id,body,created_at').eq('booking_id', id).order('id');
  if (error) throw new Error(error.message); return data ?? [];
}
export async function sendBookingMessage(id: string, body: string) { await rpc('send_booking_message', { p_booking: id, p_body: body }); }
export async function submitReview(id: string, rating: number, issue: boolean, body: string) { await rpc('submit_service_review', { p_booking: id, p_rating: rating, p_quality: issue ? 'issue' : 'good', p_body: body || null }); }

export async function myRequests(): Promise<RequestRow[]> { return isDemo ? demo.requests : rpc<RequestRow[]>('my_service_requests'); }
export async function createRequest(p: { sector: string; area: string; starts: string; ends: string | null; guests: number; budget: string; note: string }) {
  if (isDemo) { demo.requests.unshift({ id: `demo-r-${Date.now()}`, sector: p.sector, area: p.area, starts_on: p.starts, ends_on: p.ends, guests: p.guests, budget: p.budget || null, note: p.note || null, status: 'open', expires_at: new Date(Date.now() + 86400000).toISOString(), offers: [] }); return; }
  await rpc('create_service_request', { p_sector: p.sector, p_area: p.area, p_starts: p.starts, p_ends: p.ends || null, p_guests: p.guests, p_budget: p.budget || null, p_note: p.note || null });
}
export async function closeRequest(id: string) {
  if (isDemo) { const r = demo.requests.find((x) => x.id === id); if (r) r.status = 'closed'; return; }
  await rpc('close_service_request', { p_id: id });
}

// ===== Đối tác =====
export async function saveProvider(p: { id: string | null; entity: string; legal: string; trade: string; tax: string; sector: string; address: string; lat: number | null; lng: number | null; phone: string; email: string; description: string; cover: string | null }) {
  return rpc<string>('save_provider', { p_id: p.id, p_entity: p.entity, p_legal: p.legal, p_trade: p.trade, p_tax: p.tax || null, p_sector: p.sector, p_address: p.address, p_lat: p.lat, p_lng: p.lng,
    p_phone: p.phone || null, p_email: p.email || null, p_description: p.description, p_languages: ['vi'], p_cover: p.cover });
}
export async function dashboard(id: string): Promise<Dashboard> { return rpc<Dashboard>('provider_dashboard', { p_provider: id }); }
/** Tải ảnh/tệp lên bucket; thư mục đầu luôn là id người dùng (quy tắc trong storage-services.sql). */
export async function uploadFile(bucket: 'provider-docs' | 'provider-media', uri: string, name: string, contentType: string): Promise<string> {
  if (!supabase) throw new Error('demo_mode');
  const { data: u } = await supabase.auth.getUser(); if (!u.user) throw new Error('not_authenticated');
  const blob = await (await fetch(uri)).blob();
  const path = `${u.user.id}/${Date.now()}-${name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-60)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
export async function addDocument(provider: string, kind: string, path: string) { await rpc('add_provider_document', { p_provider: provider, p_kind: kind, p_path: path }); }
export async function removeDocument(id: string) {
  const path = await rpc<string>('remove_provider_document', { p_id: id });
  await supabase?.storage.from('provider-docs').remove([path]);
}
export async function submitProvider(id: string) { return rpc<string>('submit_provider', { p_id: id }); }
export async function contractDraft(id: string): Promise<any> {
  if (isDemo) return { number: 'ML-DT-2027-DEMO', terms_version: 'dv-2027-01', party_a: COMPANY, party_b: { legal_name: 'Hộ kinh doanh mẫu', trade_name: 'Gian hàng mẫu', tax_code: null, address: '', phone: null, email: null }, fee_bp: 1000, status: 'approved', signed: null };
  return rpc('provider_contract_draft', { p_provider: id });
}
export async function signContract(id: string, signer: string, hash: string) { return rpc<string>('sign_provider_contract', { p_provider: id, p_signer: signer, p_body_hash: hash }); }
export async function saveListing(provider: string, l: Partial<Listing> & { title: string; price_vnd: number; unit: Unit }) {
  return rpc<string>('save_listing', { p_id: l.id ?? null, p_provider: provider, p_title: l.title, p_description: l.description ?? '', p_price: l.price_vnd, p_unit: l.unit,
    p_capacity: l.capacity ?? 2, p_photo: l.photo ?? null, p_active: l.active ?? true, p_sort: l.sort ?? 0 });
}
export async function openRequests(provider: string): Promise<(Omit<RequestRow, 'offers' | 'status' | 'sector'> & { my_offer: any })[]> { return rpc('provider_open_requests', { p_provider: provider }); }
export async function sendOffer(request: string, provider: string, listing: string | null, price: number, note: string) { await rpc('send_service_offer', { p_request: request, p_provider: provider, p_listing: listing, p_price: price, p_note: note || null }); }
export async function providerReviews(provider: string): Promise<{ booking_id: string; code: string; rating: number; quality: string; body: string | null; reply: string | null; at: string }[]> { return rpc('provider_reviews', { p_provider: provider }); }
export async function replyReview(booking: string, reply: string) { await rpc('reply_service_review', { p_booking: booking, p_reply: reply }); }
export async function settlementLines(id: string): Promise<SettlementLine[]> { return rpc('settlement_lines', { p_settlement: id }); }
export async function checkSettlement(id: string, lines: { code: string; amount: string }[]): Promise<CheckResult> { return rpc('check_service_settlement', { p_settlement: id, p_lines: lines }); }
export async function respondSettlement(id: string, agree: boolean, note: string) { await rpc('respond_service_settlement', { p_settlement: id, p_agree: agree, p_note: note || null }); }
export async function sendFeedback(provider: string | null, kind: string, ref: string, body: string) {
  if (isDemo) return;
  await rpc('send_service_feedback', { p_provider: provider, p_kind: kind, p_ref: ref || null, p_body: body });
}
export async function myFeedback(): Promise<FeedbackRow[]> {
  if (isDemo || !supabase) return [];
  const { data } = await supabase.from('service_feedback').select('id,kind,ref,body,status,staff_reply,created_at').order('created_at', { ascending: false }).limit(50);
  return (data ?? []).map((f: any) => ({ id: f.id, kind: f.kind, ref: f.ref, body: f.body, status: f.status, reply: f.staff_reply, at: f.created_at }));
}

// ===== Người duyệt và kế toán =====
export async function reviewQueue(): Promise<any[]> { return rpc('provider_review_queue'); }
export async function reviewProvider(id: string, decision: string, note: string) { await rpc('review_provider', { p_id: id, p_decision: decision, p_note: note || null }); }
export async function setDocumentStatus(id: string, status: 'ok' | 'bad', note: string) { await rpc('set_document_status', { p_id: id, p_status: status, p_note: note || null }); }
export async function signedDocUrl(path: string): Promise<string | null> {
  if (!supabase) return null; const { data } = await supabase.storage.from('provider-docs').createSignedUrl(path, 300); return data?.signedUrl ?? null;
}
export async function feedbackQueue(): Promise<(FeedbackRow & { from: string; provider: string | null })[]> { return rpc('service_feedback_queue'); }
export async function answerFeedback(id: string, reply: string, close: boolean) { await rpc('answer_service_feedback', { p_id: id, p_reply: reply, p_close: close }); }
export async function buildSettlements(month: string) { return rpc<number>('build_service_settlements', { p_month: month }); }
export async function markPaid(id: string) { await rpc('mark_settlement_paid', { p_settlement: id }); }
export async function allSettlements(): Promise<(Settlement & { provider_id: string })[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('service_settlements').select('*').order('month', { ascending: false }).limit(200);
  return (data ?? []) as any;
}
