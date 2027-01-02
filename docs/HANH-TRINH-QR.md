# Thông báo theo hành trình và mã QR tại Hub

Từ 01/2027 app **không dùng vị trí nền** (đã chặn quyền `ACCESS_BACKGROUND_LOCATION`, bỏ geofence). Không cần tờ khai vị trí nền trên Google Play. Thông báo "đúng lúc, đúng nơi" nay đến từ máy chủ:

1. **Buổi sáng theo hành trình.** 8 giờ sáng (giờ Việt Nam), `maintenance` gọi `enqueue_journey_alerts()`. Ai có chặng trong `trip_plans` đang ở một Hub hôm nay và đã bật "Thông báo theo hành trình" thì nhận một thông báo, mở thẳng trang Hub. Mỗi người tối đa một thông báo mỗi ngày.
2. **Quét mã QR tại Hub.** Mã QR trỏ tới `https://meetlore.app/h/<slug>?qr=1`. App mở trang Hub và tự đánh dấu "Tôi đang ở Hub" (nguồn `qr`). Người bản địa của Hub (thành viên `ready`, đã bật thông báo) nhận thông báo "Có người vừa đến Hub của bạn", mỗi người tối đa một lần cho mỗi Hub trong 3 giờ. Người đã chặn hoặc bị chặn không nhận.
3. **Vị trí khi đang mở app** vẫn dùng cho bản đồ, khoảng cách tới Hub và đăng ký gian hàng.

Bật/tắt: bước "Thông báo theo hành trình" trong phần giới thiệu, hoặc *Tôi → Quyền riêng tư*. Lựa chọn lưu trên máy chủ (`notification_prefs.nearby_enabled`).

## Cài đặt

1. Chạy `supabase/migrations/0016_journey_alerts.sql`.
2. Triển khai lại `send-push` và `maintenance`.
3. Build lại app một lần (đổi quyền trong `app.json`).

## In mã QR cho Hub

Lấy danh sách đường dẫn:

```sql
select slug, 'https://meetlore.app/h/' || slug || '?qr=1' as qr_url from hubs where status = 'active' order by slug;
```

Dán mỗi đường dẫn vào một trình tạo mã QR bất kỳ, in khổ A5 kèm dòng "Quét để báo bạn đã đến Hub". Người chưa cài app quét mã sẽ thấy trang Hub trên web và lời mời tải app.
