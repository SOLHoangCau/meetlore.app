// Gửi thông báo đẩy qua Expo. Chạy mỗi phút bằng Cron, và ngay khi có dòng mới trong notification_outbox (Database Webhook),
// vì đối tác chỉ có 2 phút để xác nhận đặt chỗ. Nội dung chỉ là câu chung, không chứa tin nhắn, tên hay vị trí.
import { createClient } from 'npm:@supabase/supabase-js@2';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const TEXT: Record<string, Record<string, [string, string]>> = {
  vi: { message: ['Tin nhắn mới', 'Bạn có tin nhắn mới trên MeetLore.'], intent: ['Lời kết nối mới', 'Có người muốn kết nối với bạn.'],
    verification: ['Hồ sơ xác minh', 'Hồ sơ của bạn đã có kết quả.'], urgent_report: ['Báo cáo khẩn', 'Có báo cáo khẩn cần xử lý.'],
    notice: ['Thông báo từ MeetLore', 'Bạn có thông báo mới về tài khoản.'], session: ['Buổi chia sẻ', 'Có cập nhật về buổi chia sẻ.'],
    svc_booking: ['Đặt chỗ mới · xác nhận trong 2 phút', 'Mở ngay để nhận hoặc từ chối.'], svc_rebook: ['Khách vẫn đang chờ', 'Khách chờ thêm để bạn xác nhận đặt chỗ. Mở ngay.'],
    svc_confirmed: ['Đã xác nhận chỗ của bạn', 'Đối tác đã nhận đặt chỗ. Mở để xem chi tiết.'], svc_declined: ['Đối tác chưa nhận được', 'Chỗ này không còn trống. Xem nơi khác gần bạn.'],
    svc_expired: ['Đối tác chưa trả lời', 'Bạn có thể chờ thêm hoặc đặt chỗ khác.'], svc_cancelled: ['Đặt chỗ đã huỷ', 'Một đặt chỗ vừa được huỷ.'],
    svc_request: ['Yêu cầu mới phù hợp gian hàng', 'Có du khách cần dịch vụ bạn cung cấp. Gửi báo giá ngay.'], svc_offer: ['Có báo giá mới', 'Đối tác đã gửi báo giá cho yêu cầu của bạn.'],
    svc_provider: ['Hồ sơ gian hàng', 'Hồ sơ gian hàng của bạn đã có kết quả.'], svc_settlement: ['Bảng đối soát đã sẵn sàng', 'Mở để đối soát và xác nhận.'],
    svc_feedback: ['Phản hồi Dịch vụ', 'Có phản hồi mới về phần Dịch vụ.'], svc_review: ['Bạn thấy dịch vụ thế nào?', 'Đánh giá giúp du khách khác chọn đúng nơi.'],
    svc_booking_message: ['Tin nhắn đặt chỗ', 'Bạn có tin nhắn mới về một đặt chỗ.'],
    journey: ['Hôm nay bạn ở một Hub trong hành trình', 'Mở để xem ai muốn trao đổi tại Hub hôm nay.'], hub_arrival: ['Có người vừa đến Hub của bạn', 'Một thành viên đang có mặt tại Hub. Mở để kết nối.'] },
  en: { message: ['New message', 'You have a new message on MeetLore.'], intent: ['New connection request', 'Someone would like to connect with you.'],
    verification: ['Verification', 'Your verification has a result.'], urgent_report: ['Urgent report', 'An urgent report needs attention.'],
    notice: ['Notice from MeetLore', 'You have a new account notice.'], session: ['Sharing session', 'There is an update about a sharing session.'],
    svc_booking: ['New booking · confirm within 2 minutes', 'Open now to accept or decline.'], svc_rebook: ['The guest is still waiting', 'The guest is waiting for your confirmation. Open now.'],
    svc_confirmed: ['Your booking is confirmed', 'The partner accepted your booking. Open for details.'], svc_declined: ['Not available', 'This place is not available. See others nearby.'],
    svc_expired: ['No answer yet', 'You can wait a little longer or book somewhere else.'], svc_cancelled: ['Booking cancelled', 'A booking was just cancelled.'],
    svc_request: ['New matching request', 'A traveller needs a service you offer. Send a quote now.'], svc_offer: ['New quote', 'A partner sent a quote for your request.'],
    svc_provider: ['Shop application', 'Your shop application has a result.'], svc_settlement: ['Monthly statement ready', 'Open to reconcile and confirm.'],
    svc_feedback: ['Services feedback', 'There is new feedback about Services.'], svc_review: ['How was it?', 'Your review helps other travellers choose.'],
    svc_booking_message: ['Booking message', 'You have a new message about a booking.'],
    journey: ['You are at a Hub in your journey today', 'Open to see who wants to exchange at the Hub today.'], hub_arrival: ['Someone just arrived at your Hub', 'A member is at the Hub now. Open to connect.'] },
};
const ROUTE: Record<string, (ref: string | null) => string> = {
  message: (ref) => `/messages/${ref}`, intent: () => '/connect', verification: () => '/verification',
  urgent_report: () => '/admin/reports', notice: () => '/me', session: () => '/journey',
  svc_booking: (ref) => `/dich-vu/dat-cho/${ref}`, svc_rebook: (ref) => `/dich-vu/dat-cho/${ref}`, svc_confirmed: (ref) => `/dich-vu/dat-cho/${ref}`,
  svc_declined: (ref) => `/dich-vu/dat-cho/${ref}`, svc_expired: (ref) => `/dich-vu/dat-cho/${ref}`, svc_cancelled: (ref) => `/dich-vu/dat-cho/${ref}`,
  svc_review: (ref) => `/dich-vu/dat-cho/${ref}`, svc_booking_message: (ref) => `/dich-vu/dat-cho/${ref}`,
  svc_request: () => '/dich-vu/doi-tac', svc_offer: () => '/dich-vu/yeu-cau', svc_provider: () => '/dich-vu/doi-tac',
  svc_settlement: () => '/dich-vu/doi-tac/doi-soat', svc_feedback: () => '/dich-vu/toi',
  journey: (ref) => (ref ? `/h/${ref}` : '/journey'), hub_arrival: (ref) => (ref ? `/h/${ref}` : '/hubs'),
};
// Đặt chỗ mới phải đến ngay: kênh Android mức cao (app tạo kênh "bookings"), ưu tiên cao trên cả hai hệ điều hành.
const URGENT = new Set(['svc_booking', 'svc_rebook']);

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) return new Response('forbidden', { status: 403 });
  await db.rpc('expire_service_holds').then(() => {}, () => {});
  const { data } = await db.rpc('pending_push', { p_limit: 200 });
  const rows = (data ?? []) as { id: number; kind: string; ref: string | null; locale: string; attempts: number; tokens: string[] }[];
  if (!rows.length) return Response.json({ sent: 0 });
  const messages = rows.flatMap((r) => {
    const [title, body] = (TEXT[r.locale] ?? TEXT.en)[r.kind] ?? TEXT.en.notice;
    const urgent = URGENT.has(r.kind);
    return r.tokens.map((to) => ({ to, title, body, sound: 'default', data: { url: ROUTE[r.kind]?.(r.ref) ?? '/' },
      ...(urgent ? { priority: 'high', channelId: 'bookings', ttl: 120, interruptionLevel: 'time-sensitive' } : {}) }));
  });
  let ok = true;
  for (let i = 0; i < messages.length; i += 100) {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(messages.slice(i, i + 100)),
    });
    if (!res.ok) ok = false;
  }
  const ids = rows.map((r) => r.id);
  if (ok) await db.from('notification_outbox').update({ sent_at: new Date().toISOString() }).in('id', ids);
  else for (const r of rows) await db.from('notification_outbox').update({ attempts: r.attempts + 1 }).eq('id', r.id);
  return Response.json({ sent: ok ? messages.length : 0 });
});
