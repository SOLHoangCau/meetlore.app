# MeetLore Dịch vụ – cài đặt và vận hành

Phần **Dịch vụ đối tác** nằm cạnh phần **Tri thức**. Du khách tìm gian hàng đã xác minh trên bản đồ, đặt chỗ và trả tiền tại chỗ (hoặc qua MeetLore khi đã có cổng thanh toán được cấp phép). Đối tác có đăng ký kinh doanh mở gian hàng, ký hợp đồng điện tử, xác nhận đặt chỗ trong **2 phút** và tự đối soát hằng tháng.

- Thiết kế: https://claude.ai/artifact/BjrQtyZ7AGSFX7jmpfKWdf
- Xem trước màn hình: https://claude.ai/artifact/DxscjBvFGxSdGbuj9ur7qH
- Điều khoản dự thảo (chờ luật sư): https://claude.ai/artifact/FnLaVgMJNaPVWsBvGEtuPP

Cả phần Dịch vụ **tắt mặc định** (cờ `services_enabled`). Khi tắt, khách không thấy gian hàng nhưng đối tác vẫn đăng ký, nộp giấy tờ và ký hợp đồng được (mục "Đăng ký gian hàng đối tác" trong tab Tôi của phần Tri thức). Người có vai trò `admin` hoặc `service_reviewer` luôn thấy phần Dịch vụ để thử.

## 1. Cơ sở dữ liệu

1. Chạy `supabase/migrations/0015_services.sql` trong SQL Editor.
2. Chạy `supabase/storage-services.sql` (tạo bucket `provider-docs` riêng tư và `provider-media` công khai).
3. Giao vai trò cho người duyệt gian hàng và kế toán:

```sql
insert into user_roles(user_id, role) select id, 'service_reviewer' from auth.users where email = '<email người duyệt>';
insert into user_roles(user_id, role) select id, 'finance' from auth.users where email = '<email kế toán>';
```

## 2. Hàm Edge Function và Webhook

1. Triển khai hàm mới `verify-provider-ai` và triển khai lại `send-push`, `maintenance` (đã sửa).
2. Tạo **2 Database Webhook** (Database → Webhooks), đều thêm header `x-webhook-secret` = giá trị `WEBHOOK_SECRET` đang dùng:

| Bảng | Sự kiện | Gọi hàm | Để làm gì |
|---|---|---|---|
| `notification_outbox` | INSERT | `send-push` | Gửi thông báo đẩy **ngay**, vì đối tác chỉ có 2 phút để xác nhận |
| `providers` | UPDATE | `verify-provider-ai` | AI sơ duyệt khi đối tác gửi hồ sơ (hàm tự bỏ qua nếu trạng thái không phải `ai_review`) |

Lịch chạy cũ giữ nguyên: `send-push` mỗi phút (gửi lại tin lỗi, dọn giữ chỗ hết hạn), `maintenance` mỗi giờ (gọi lại AI cho hồ sơ kẹt, lập bảng đối soát lúc 1 giờ sáng ngày 1 hằng tháng).

Hàm `verify-provider-ai` dùng chung `ANTHROPIC_API_KEY`, `AI_REVIEW_MODEL`, `AI_REVIEW_INCLUDE_IMAGES` với hàm xác minh danh tính. Ảnh CCCD **không** gửi cho AI; chỉ gửi giấy đăng ký kinh doanh và giấy phép ngành.

## 3. App

- Cần build lại app một lần vì có thêm `expo-print` và `expo-sharing` (xuất hợp đồng PDF) và kênh thông báo Android `bookings` (mức cao, có chuông).
- Sau khi đăng nhập, app mở **trang Home** (`/home`) với hai cửa: Kết nối tri thức và Kết nối dịch vụ. Các tab Tri thức có thêm nút Trang chủ và nút "Sang dịch vụ"; các tab Dịch vụ có nút "Tri thức".

## 4. Đổi bằng SQL, không cần build lại

```sql
-- Mở phần Dịch vụ cho mọi người, và mở lựa chọn "Thanh toán qua MeetLore"
update platform_flags set enabled = true where key = 'services_enabled';
update platform_flags set enabled = true where key = 'payments_in_app';   -- chỉ khi đã ký với cổng thanh toán được NHNN cấp phép

-- Thời gian đối tác phải xác nhận (giây). Mặc định 120 giây cho mọi ngành.
update service_hold_rules set hold_seconds = 90 where sector = 'food';

-- Khách được "chờ thêm" mấy lần sau khi hết giờ, và trong bao lâu
update platform_settings set value = 2 where key = 'service_rehold_max';
update platform_settings set value = 10 where key = 'service_rehold_window_min';

-- Phí nền tảng (phần vạn): 1000 = 10%. Chỉ áp dụng cho đặt chỗ mới.
update platform_settings set value = 1000 where key = 'service_fee_bp';

-- Thêm ngành mới (màu nốt trên bản đồ, chữ cái trên nốt, giấy tờ bắt buộc)
insert into service_sectors(code, name_vi, name_en, color, letter, required_docs, sort)
values ('spa', 'Chăm sóc sức khoẻ', 'Wellness', '#0E7490', 'S', '{business_license,id_card,photos}', 8);
insert into service_hold_rules(sector, hold_seconds) values ('spa', 120);

-- Người đại diện Bên A trong hợp đồng (đang để trống)
update platform_company set representative = '<Họ tên>, Giám đốc';

-- Khối trên trang Home: dải trượt (carousel), nhà tài trợ (sponsor), hoạt động (activity)
insert into home_blocks(kind, sort, title_vi, title_en, subtitle_vi, tag_vi, image, link)
values ('carousel', 1, 'Homestay Phố Cổ', 'Old Quarter Homestay', 'Từ 650.000 đ/đêm', 'Lưu trú', 'home/homestay.webp', '/dich-vu/gian-hang/<id gian hàng>'),
       ('sponsor', 1, 'Tên nhà tài trợ', null, 'Đồng hành cùng MeetLore', 'Nhà tài trợ', 'home/sponsor.webp', 'https://...'),
       ('activity', 1, 'Sự kiện tại Hub Văn Miếu', 'Event at Van Mieu Hub', 'Thứ Bảy 10/01', 'Sự kiện', null, '/h/van-mieu');
```

Ảnh của khối Home đặt trong bucket `media` (ví dụ `home/homestay.webp`) hoặc dùng đường dẫn `https://`. Khi chưa có khối `carousel`, Home tự hiện các gian hàng đang mở.

## 5. Luồng đặt chỗ

1. Khách chọn dịch vụ, ngày, số khách, cách thanh toán → **Giữ chỗ**. Đối tác nhận thông báo ngay (kênh `bookings`, ưu tiên cao).
2. Đối tác bấm **Nhận** hoặc **Từ chối** trong thời gian giữ (mặc định 2 phút). Khách thấy đồng hồ đếm ngược theo giờ máy chủ.
3. Hết giờ mà chưa ai nhận: khách được báo, chọn **Chờ thêm** (báo đối tác lần nữa, tối đa 2 lần trong 10 phút) hoặc **Đặt chỗ khác**.
4. Sau khi phục vụ, đối tác bấm **Đã phục vụ xong** (hoặc **Khách không đến**). Khách được mời đánh giá; đánh giá có ô **báo cáo chất lượng** đi thẳng vào hàng chờ người duyệt.

## 6. Đăng ký gian hàng và hợp đồng

1. Thông tin pháp lý, vị trí, giấy tờ theo ngành (tự kiểm tra số cuối mã số thuế).
2. Gửi duyệt → AI đọc giấy tờ, gắn rủi ro Thấp/Trung bình/Cao (luật cố định không cho AI hạ mức rủi ro).
3. Người duyệt xem giấy tờ (liên kết 5 phút), đánh dấu từng giấy, quyết định. Duyệt hồ sơ rủi ro cao phải ghi lý do.
4. Đối tác đọc hợp đồng, tick xác nhận, gõ họ tên để ký. Máy chủ lưu người ký, thời gian và dấu vân tay SHA-256 của toàn văn. Đối tác tải PDF bất cứ lúc nào.

Bên A lấy từ bảng `platform_company`: Công ty TNHH XD và TM Siêu Hà, 4/24 Đặng Tiến Đông, Phường Đống Đa, TP Hà Nội; MST 0101039719; 024 38331155; meetloreapp@gmail.com.

**Chưa làm:** ký bằng mã OTP qua SMS hoặc email. Hiện ký bằng họ tên và hai ô xác nhận trong phiên đăng nhập đã xác minh danh tính. Nên hỏi luật sư trước khi mở rộng.

## 7. Đối soát (tab Tôi → Đối soát)

- Ngày 1 hằng tháng máy chủ lập bảng cho tháng trước: số đơn hoàn tất, doanh thu trả tại chỗ và qua MeetLore, phí 10%, số tiền bên nào trả bên nào.
- Đối tác **tải file CSV** (mở được bằng Excel), hoặc **tự đối soát**: chọn file CSV của mình (cột mã đặt chỗ và số tiền), máy chủ chỉ ra đơn khớp, đơn thiếu và đơn lệch tiền.
- Đối tác **xác nhận** hoặc **khiếu nại** (bắt buộc ghi lý do) và gửi **phản hồi** cho MeetLore. Kế toán trả lời trong Quản trị → Dịch vụ, đánh dấu **đã thanh toán**.

## 8. Việc pháp lý trước khi mở cho mọi người

- Đăng ký nền tảng thương mại điện tử trung gian (Luật Thương mại điện tử 2025, hiệu lực 01/7/2026).
- Luật sư xem Điều khoản dịch vụ và mẫu hợp đồng trong `src/services/format.ts` (hàm `contractText`).
- Bật `payments_in_app` chỉ sau khi ký với cổng trung gian thanh toán được cấp phép và sẵn sàng khấu trừ thuế thay cho hộ kinh doanh (Nghị định 117/2025).
- Đổi khai báo Google Play từ "không bán hàng" sang có giao dịch.
