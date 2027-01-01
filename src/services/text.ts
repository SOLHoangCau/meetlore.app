// Chữ của phần Dịch vụ (tiếng Việt và tiếng Anh). Ngôn ngữ khác dùng tiếng Anh, giống nội dung của phần Tri thức.
import { useApp } from '../lib/store';

const vi = {
  homeHello: 'Xin chào, {x}', homeQ: 'Hôm nay bạn muốn kết nối điều gì?', homeKnow: 'Kết nối tri thức', homeKnowB: 'Gặp người bản địa tại Hub: ngôn ngữ, nghề, văn hoá',
  homeSvc: 'Kết nối dịch vụ', homeSvcB: 'Lưu trú, ăn uống, tour, điểm tham quan đã xác minh', homeSoon: 'Sắp mở', homePartners: 'Đối tác nổi bật', homeMap: 'Xem bản đồ',
  homeSponsors: 'Nhà tài trợ và hoạt động', homeNoBlocks: 'Nội dung sẽ hiện ở đây khi có đối tác và hoạt động mới.',
  toKnow: 'Tri thức', toSvc: 'Sang dịch vụ', home: 'Trang chủ',
  tabExplore: 'Khám phá', tabBookings: 'Đặt chỗ', tabMessages: 'Tin nhắn', tabMe: 'Tôi',
  svcTitle: 'Dịch vụ đối tác', svcClosed: 'Phần Dịch vụ đang chuẩn bị', svcClosedB: 'MeetLore đang duyệt các đối tác đầu tiên. Bạn vẫn dùng phần Tri thức như bình thường.',
  search: 'Tìm homestay, nhà hàng, tour, điểm tham quan…', all: 'Tất cả', list: 'Danh sách', mapView: 'Bản đồ', noResults: 'Chưa có đối tác phù hợp.',
  verified: 'Đăng ký kinh doanh đã xác minh', from: 'Từ {x}', reviews: '{n} đánh giá', noReviews: 'Chưa có đánh giá',
  unit_night: '/đêm', unit_person: '/khách', unit_portion: '/suất', unit_ticket: '/vé', unit_trip: '/chuyến', unit_hour: '/giờ', unit_package: '/gói',
  shopServices: 'Dịch vụ của gian hàng', directions: 'Chỉ đường', call: 'Gọi', start: 'Ngày', end: 'Đến ngày', slot: 'Giờ (ví dụ 19:00)', guests: 'Số khách', guestsN: '{n} khách',
  note: 'Ghi chú cho đối tác', payHow: 'Chọn cách thanh toán', payOnSite: 'Trả tại chỗ', payPlatform: 'Thanh toán qua MeetLore',
  payPlatformOff: 'Thanh toán qua MeetLore sẽ mở khi có cổng thanh toán được cấp phép.', total: 'Tổng', hold: 'Giữ chỗ', holdNote: 'Đối tác có {n} giây để xác nhận',
  dateFormat: 'Ngày theo dạng 2027-01-31', needDate: 'Chọn ngày', priceNote: 'Giá do đối tác niêm yết. Bạn không trả thêm phí cho MeetLore.',
  st_held: 'Đang chờ đối tác', st_confirmed: 'Đã xác nhận', st_declined: 'Đối tác từ chối', st_expired: 'Hết giờ chờ', st_cancelled: 'Đã huỷ', st_completed: 'Đã hoàn tất', st_no_show: 'Khách không đến',
  holding: 'Đang giữ chỗ cho bạn', holdingB: 'Đối tác đang được báo. Thường chỉ mất vài giây.', secLeft: 'còn {n} giây',
  expiredT: 'Đối tác chưa trả lời', expiredB: 'Bạn có thể chờ thêm để MeetLore báo đối tác lần nữa, hoặc đặt chỗ khác.', waitMore: 'Chờ thêm', bookElse: 'Đặt chỗ khác',
  declinedB: 'Chỗ này không còn trống. Xem nơi khác gần bạn.', confirmedB: 'Đối tác đã nhận. Đưa mã đặt chỗ khi đến nơi.',
  code: 'Mã đặt chỗ', cancel: 'Huỷ đặt chỗ', cancelQ: 'Huỷ đặt chỗ này?', accept: 'Nhận', decline: 'Từ chối', complete: 'Đã phục vụ xong', noShow: 'Khách không đến',
  newBooking: 'Đặt chỗ mới · trả lời trong {n} giây', messages: 'Tin nhắn', typeMessage: 'Nhắn cho bên kia…', send: 'Gửi', noMessages: 'Chưa có tin nhắn.',
  bookingsEmpty: 'Bạn chưa có đặt chỗ nào.', active: 'Đang xử lý', upcoming: 'Sắp tới', past: 'Đã qua', guestName: 'Khách: {x}',
  reviewT: 'Đánh giá dịch vụ', rating: 'Chấm điểm', qualityIssue: 'Báo cáo chất lượng không đúng mô tả', reviewBody: 'Nhận xét', sendReview: 'Gửi đánh giá', reviewed: 'Cảm ơn bạn đã đánh giá.',
  meJourney: 'Dùng hành trình Tri thức', meJourneyB: 'Gợi ý dịch vụ gần nơi bạn sẽ đến', requests: 'Yêu cầu', journey: 'Hành trình', saved: 'Đã lưu', rate: 'Đánh giá',
  shop: 'Gian hàng', notices: 'Thông báo', terms: 'Điều khoản', help: 'Hỗ trợ', settlement: 'Đối soát', feedback: 'Phản hồi',
  myRequests: 'Yêu cầu của tôi', newRequest: '+ Tạo yêu cầu', noRequests: 'Chưa có yêu cầu. Mô tả điều bạn cần, đối tác phù hợp sẽ gửi báo giá.',
  reqSector: 'Loại dịch vụ', reqArea: 'Khu vực (ví dụ: phố cổ Hội An)', reqBudget: 'Ngân sách (không bắt buộc)', reqSend: 'Gửi yêu cầu', reqOffers: '{n} báo giá', reqWaiting: 'Đang chờ báo giá',
  reqClose: 'Đóng yêu cầu', offerBook: 'Chọn báo giá này', reqClosed: 'Đã đóng',
  becomePartner: 'Đăng ký gian hàng đối tác', myShops: 'Gian hàng của tôi',
  pTitle: 'Gian hàng đối tác', pStep1: 'Thông tin', pStep2: 'Giấy tờ', pStep3: 'AI kiểm tra', pStep4: 'Admin duyệt', pStep5: 'Ký hợp đồng',
  pEntity: 'Loại hình', e_company: 'Công ty', e_household: 'Hộ kinh doanh', e_individual: 'Cá nhân (hướng dẫn viên có thẻ)',
  pLegal: 'Tên trên giấy đăng ký kinh doanh', pTrade: 'Tên gian hàng', pTax: 'Mã số thuế', pSector: 'Ngành', pAddress: 'Địa chỉ', pLat: 'Vĩ độ', pLng: 'Kinh độ',
  pUseLocation: 'Lấy vị trí hiện tại', pPhone: 'Điện thoại liên hệ', pEmail: 'Email', pDesc: 'Giới thiệu gian hàng', pSave: 'Lưu thông tin',
  pDocs: 'Giấy tờ bắt buộc', pUpload: 'Tải lên', pRetake: 'Chụp lại', pSubmit: 'Gửi duyệt', pSubmitB: 'AI đọc giấy tờ trong vài phút và gắn mức rủi ro. Người duyệt xem trong 1–2 ngày làm việc. Bạn nhận thông báo ở mỗi bước.',
  doc_business_license: 'Giấy chứng nhận đăng ký kinh doanh', doc_id_card: 'CCCD người đại diện', doc_security_cert: 'Giấy đủ điều kiện an ninh trật tự', doc_food_safety: 'Giấy an toàn thực phẩm',
  doc_travel_license: 'Giấy phép kinh doanh lữ hành', doc_guide_card: 'Thẻ hướng dẫn viên', doc_photos: 'Ảnh mặt tiền và không gian', doc_other: 'Giấy tờ khác',
  docOk: 'Đã duyệt', docBad: 'Cần chụp lại', docPending: 'Đã tải lên',
  ps_draft: 'Bản nháp', ps_ai_review: 'AI đang kiểm tra', ps_awaiting_admin: 'Chờ người duyệt', ps_needs_info: 'Cần bổ sung', ps_approved: 'Đã duyệt', ps_rejected: 'Không được duyệt', ps_suspended: 'Tạm ngưng',
  pNeedsContract: 'Hồ sơ đã được duyệt. Ký hợp đồng điện tử để mở gian hàng.', pLive: 'Gian hàng đang mở', pListings: 'Dịch vụ và giá', pAddListing: '+ Thêm dịch vụ',
  lTitle: 'Tên dịch vụ', lDesc: 'Mô tả ngắn', lPrice: 'Giá (đồng)', lUnit: 'Tính theo', lCapacity: 'Số khách tối đa', lActive: 'Đang bán', lSave: 'Lưu dịch vụ',
  pHeld: 'Đặt chỗ đang chờ bạn', pOpenRequests: 'Yêu cầu của du khách', offerPrice: 'Giá báo (đồng)', offerNote: 'Lời nhắn', offerSend: 'Gửi báo giá', offerSent: 'Đã gửi báo giá',
  cTitle: 'Hợp đồng đối tác', cNo: 'Hợp đồng số', cPartyA: 'Bên A', cPartyB: 'Bên B', cAddress: 'Địa chỉ', cTax: 'Mã số thuế', cPhone: 'Điện thoại', cEmail: 'Email', cRep: 'Đại diện',
  cFee: 'Phí nền tảng', cFeeV: '{x}% giá trị đặt chỗ hoàn tất', cSettle: 'Đối soát', cSettleV: 'Ngày 05 hằng tháng', cTerm: 'Thời hạn', cTermV: '12 tháng, tự gia hạn',
  cRead: 'Tôi đã đọc hợp đồng và Điều khoản sử dụng MeetLore Dịch vụ', cAuth: 'Tôi là người đại diện hợp pháp hoặc được uỷ quyền ký', cSigner: 'Họ tên người ký',
  cSign: 'Ký hợp đồng', cDraftPdf: 'Tải bản nháp PDF', cPdf: 'Tải hợp đồng PDF', cSigned: 'Đã ký ngày {x}', cBlank: '[để trống]',
  sTitle: 'Đối soát', sMonth: 'Tháng {x}', sBookings: '{n} đơn hoàn tất', sOnsite: 'Trả tại chỗ', sPlatform: 'Qua MeetLore', sFee: 'Phí nền tảng', sNetPay: 'Bạn trả MeetLore', sNetGet: 'MeetLore trả bạn',
  sDownload: 'Tải file đối soát (CSV)', sCheck: 'Tự đối soát với file của tôi', sCheckB: 'Chọn file CSV có cột mã đặt chỗ và số tiền. MeetLore so với dữ liệu trên máy chủ.',
  sMatched: 'Khớp {n}/{m} đơn', sMissingFile: 'Có trên MeetLore, thiếu trong file: {x}', sMissingServer: 'Có trong file, không có trên MeetLore: {x}', sDiff: 'Lệch số tiền: {x}',
  sAgree: 'Xác nhận đúng', sDispute: 'Không đồng ý', sDisputeNote: 'Lý do (bắt buộc khi không đồng ý)', sEmpty: 'Chưa có bảng đối soát. Bảng được lập ngày 1 hằng tháng.',
  ss_sent: 'Chờ bạn xác nhận', ss_confirmed: 'Đã xác nhận', ss_disputed: 'Đang khiếu nại', ss_paid: 'Đã thanh toán',
  fTitle: 'Phản hồi', fKind: 'Chủ đề', fk_platform: 'Góp ý cho MeetLore', fk_settlement: 'Đối soát', fk_quality: 'Chất lượng dịch vụ', fk_app: 'Lỗi ứng dụng', fBody: 'Nội dung', fSend: 'Gửi phản hồi',
  fSent: 'Đã gửi. MeetLore sẽ trả lời trong mục này.', fReply: 'MeetLore trả lời: {x}', fMine: 'Phản hồi đã gửi', revTitle: 'Đánh giá của khách', revReply: 'Trả lời khách', revSendReply: 'Gửi trả lời',
  quality_issue: 'Báo cáo chất lượng', saved_ok: 'Đã lưu', err: 'Có lỗi: {x}', loading: 'Đang tải…', demo: 'Bản demo: dữ liệu mẫu.',
  e_missing_documents: 'Còn thiếu giấy tờ: {x}', e_hold_expired: 'Đã quá thời gian giữ chỗ.', e_services_closed: 'Phần Dịch vụ chưa mở.', e_over_capacity: 'Vượt số khách tối đa.',
  e_date_in_past: 'Ngày đã qua.', e_too_many_holds: 'Bạn đang có 3 chỗ chờ xác nhận.', e_location_required: 'Cần vị trí gian hàng trên bản đồ.', e_tax_code_required: 'Cần mã số thuế.',
  adProviders: 'Gian hàng chờ duyệt', adServices: 'Dịch vụ: phản hồi và đối soát', adDecide: 'Quyết định', adNote: 'Ghi chú cho đối tác (bắt buộc với rủi ro cao)', adOpenDoc: 'Mở', adBuild: 'Lập đối soát tháng', adPaid: 'Đã thanh toán', adReply: 'Trả lời', adClose: 'Trả lời và đóng', risk_low: 'Rủi ro thấp', risk_medium: 'Rủi ro trung bình', risk_high: 'Rủi ro cao', adDecisions: 'Duyệt|Cần bổ sung|Từ chối|Tạm ngưng',
  hubAlertNeedAlways: 'Chưa bật được. Cần cho phép thông báo và vị trí "Luôn cho phép" (Cài đặt → Ứng dụng → MeetLore → Quyền → Vị trí). Sau đó mở lại app, thông báo gần Hub sẽ tự bật.',
  e_verification_required: 'Cần xác minh danh tính trước khi mở gian hàng.', e_note_required: 'Cần ghi lý do.', e_payments_in_app_off: 'Chưa mở thanh toán qua MeetLore.',
};
export type SKey = keyof typeof vi;
const en: Record<SKey, string> = {
  homeHello: 'Hello, {x}', homeQ: 'What would you like to connect with today?', homeKnow: 'Knowledge', homeKnowB: 'Meet locals at a Hub: language, crafts, culture',
  homeSvc: 'Services', homeSvcB: 'Verified stays, food, tours and sights', homeSoon: 'Coming soon', homePartners: 'Featured partners', homeMap: 'See map',
  homeSponsors: 'Sponsors and activities', homeNoBlocks: 'New partners and activities will appear here.',
  toKnow: 'Knowledge', toSvc: 'Services', home: 'Home',
  tabExplore: 'Explore', tabBookings: 'Bookings', tabMessages: 'Messages', tabMe: 'Me',
  svcTitle: 'Partner services', svcClosed: 'Services are being prepared', svcClosedB: 'MeetLore is reviewing the first partners. Knowledge works as usual.',
  search: 'Search stays, restaurants, tours, sights…', all: 'All', list: 'List', mapView: 'Map', noResults: 'No matching partners yet.',
  verified: 'Business registration verified', from: 'From {x}', reviews: '{n} reviews', noReviews: 'No reviews yet',
  unit_night: '/night', unit_person: '/guest', unit_portion: '/portion', unit_ticket: '/ticket', unit_trip: '/trip', unit_hour: '/hour', unit_package: '/package',
  shopServices: 'Services', directions: 'Directions', call: 'Call', start: 'Date', end: 'Until', slot: 'Time (e.g. 19:00)', guests: 'Guests', guestsN: '{n} guests',
  note: 'Note to the partner', payHow: 'How will you pay?', payOnSite: 'Pay on site', payPlatform: 'Pay through MeetLore',
  payPlatformOff: 'Paying through MeetLore opens once a licensed payment gateway is in place.', total: 'Total', hold: 'Hold', holdNote: 'The partner has {n} seconds to confirm',
  dateFormat: 'Date as 2027-01-31', needDate: 'Pick a date', priceNote: 'Prices are set by the partner. You pay MeetLore nothing extra.',
  st_held: 'Waiting for partner', st_confirmed: 'Confirmed', st_declined: 'Declined', st_expired: 'No answer', st_cancelled: 'Cancelled', st_completed: 'Completed', st_no_show: 'No-show',
  holding: 'Holding your place', holdingB: 'The partner is being notified. This usually takes seconds.', secLeft: '{n} s left',
  expiredT: 'No answer yet', expiredB: 'Wait a little longer and MeetLore will notify the partner again, or book somewhere else.', waitMore: 'Wait longer', bookElse: 'Book elsewhere',
  declinedB: 'This place is not available. See others nearby.', confirmedB: 'Confirmed. Show your booking code on arrival.',
  code: 'Booking code', cancel: 'Cancel booking', cancelQ: 'Cancel this booking?', accept: 'Accept', decline: 'Decline', complete: 'Served', noShow: 'Guest did not come',
  newBooking: 'New booking · answer within {n} s', messages: 'Messages', typeMessage: 'Write a message…', send: 'Send', noMessages: 'No messages yet.',
  bookingsEmpty: 'You have no bookings yet.', active: 'In progress', upcoming: 'Upcoming', past: 'Past', guestName: 'Guest: {x}',
  reviewT: 'Review', rating: 'Rating', qualityIssue: 'Report that the service did not match the description', reviewBody: 'Comment', sendReview: 'Send review', reviewed: 'Thanks for your review.',
  meJourney: 'Use my Knowledge journey', meJourneyB: 'Suggest services near where you are going', requests: 'Requests', journey: 'Journey', saved: 'Saved', rate: 'Reviews',
  shop: 'My shop', notices: 'Notifications', terms: 'Terms', help: 'Help', settlement: 'Statements', feedback: 'Feedback',
  myRequests: 'My requests', newRequest: '+ New request', noRequests: 'No requests yet. Describe what you need and matching partners will send quotes.',
  reqSector: 'Service type', reqArea: 'Area (e.g. Hoi An old town)', reqBudget: 'Budget (optional)', reqSend: 'Send request', reqOffers: '{n} quotes', reqWaiting: 'Waiting for quotes',
  reqClose: 'Close request', offerBook: 'Choose this quote', reqClosed: 'Closed',
  becomePartner: 'Open a partner shop', myShops: 'My shops',
  pTitle: 'Partner shop', pStep1: 'Details', pStep2: 'Documents', pStep3: 'AI check', pStep4: 'Review', pStep5: 'Contract',
  pEntity: 'Business type', e_company: 'Company', e_household: 'Household business', e_individual: 'Individual (licensed guide)',
  pLegal: 'Name on business registration', pTrade: 'Shop name', pTax: 'Tax code', pSector: 'Sector', pAddress: 'Address', pLat: 'Latitude', pLng: 'Longitude',
  pUseLocation: 'Use my current location', pPhone: 'Contact phone', pEmail: 'Email', pDesc: 'About the shop', pSave: 'Save details',
  pDocs: 'Required documents', pUpload: 'Upload', pRetake: 'Retake', pSubmit: 'Submit for review', pSubmitB: 'AI reads the documents within minutes and assigns a risk level. A reviewer decides within 1–2 working days. You are notified at each step.',
  doc_business_license: 'Business registration certificate', doc_id_card: 'Representative ID card', doc_security_cert: 'Security and order certificate', doc_food_safety: 'Food safety certificate',
  doc_travel_license: 'Travel business licence', doc_guide_card: 'Tour guide card', doc_photos: 'Photos of the front and space', doc_other: 'Other document',
  docOk: 'Approved', docBad: 'Please retake', docPending: 'Uploaded',
  ps_draft: 'Draft', ps_ai_review: 'AI checking', ps_awaiting_admin: 'Awaiting review', ps_needs_info: 'More info needed', ps_approved: 'Approved', ps_rejected: 'Not approved', ps_suspended: 'Suspended',
  pNeedsContract: 'Approved. Sign the e-contract to open your shop.', pLive: 'Shop is open', pListings: 'Services and prices', pAddListing: '+ Add service',
  lTitle: 'Service name', lDesc: 'Short description', lPrice: 'Price (VND)', lUnit: 'Priced per', lCapacity: 'Max guests', lActive: 'On sale', lSave: 'Save service',
  pHeld: 'Bookings waiting for you', pOpenRequests: 'Traveller requests', offerPrice: 'Quote (VND)', offerNote: 'Message', offerSend: 'Send quote', offerSent: 'Quote sent',
  cTitle: 'Partner contract', cNo: 'Contract no.', cPartyA: 'Party A', cPartyB: 'Party B', cAddress: 'Address', cTax: 'Tax code', cPhone: 'Phone', cEmail: 'Email', cRep: 'Representative',
  cFee: 'Platform fee', cFeeV: '{x}% of each completed booking', cSettle: 'Statement', cSettleV: 'The 5th of each month', cTerm: 'Term', cTermV: '12 months, auto-renewing',
  cRead: 'I have read the contract and the MeetLore Services Terms of Use', cAuth: 'I am the legal representative or authorised to sign', cSigner: 'Signer full name',
  cSign: 'Sign contract', cDraftPdf: 'Download draft PDF', cPdf: 'Download contract PDF', cSigned: 'Signed on {x}', cBlank: '[blank]',
  sTitle: 'Statements', sMonth: 'Month {x}', sBookings: '{n} completed bookings', sOnsite: 'Paid on site', sPlatform: 'Through MeetLore', sFee: 'Platform fee', sNetPay: 'You pay MeetLore', sNetGet: 'MeetLore pays you',
  sDownload: 'Download statement (CSV)', sCheck: 'Reconcile with my own file', sCheckB: 'Choose a CSV with booking code and amount columns. MeetLore compares it with the server.',
  sMatched: '{n}/{m} bookings match', sMissingFile: 'On MeetLore, missing in your file: {x}', sMissingServer: 'In your file, not on MeetLore: {x}', sDiff: 'Amount differs: {x}',
  sAgree: 'Confirm', sDispute: 'Dispute', sDisputeNote: 'Reason (required to dispute)', sEmpty: 'No statement yet. Statements are prepared on the 1st of each month.',
  ss_sent: 'Awaiting your confirmation', ss_confirmed: 'Confirmed', ss_disputed: 'Disputed', ss_paid: 'Paid',
  fTitle: 'Feedback', fKind: 'Topic', fk_platform: 'Suggestion for MeetLore', fk_settlement: 'Statement', fk_quality: 'Service quality', fk_app: 'App problem', fBody: 'Message', fSend: 'Send feedback',
  fSent: 'Sent. MeetLore will reply here.', fReply: 'MeetLore replied: {x}', fMine: 'Your feedback', revTitle: 'Guest reviews', revReply: 'Reply to guest', revSendReply: 'Send reply',
  quality_issue: 'Quality report', saved_ok: 'Saved', err: 'Error: {x}', loading: 'Loading…', demo: 'Demo: sample data.',
  e_missing_documents: 'Missing documents: {x}', e_hold_expired: 'The hold time has passed.', e_services_closed: 'Services are not open yet.', e_over_capacity: 'Too many guests.',
  e_date_in_past: 'That date has passed.', e_too_many_holds: 'You already have 3 bookings waiting.', e_location_required: 'Set the shop location on the map.', e_tax_code_required: 'Tax code required.',
  adProviders: 'Shops awaiting review', adServices: 'Services: feedback and statements', adDecide: 'Decision', adNote: 'Note to the partner (required for high risk)', adOpenDoc: 'Open', adBuild: 'Build monthly statements', adPaid: 'Mark paid', adReply: 'Reply', adClose: 'Reply and close', risk_low: 'Low risk', risk_medium: 'Medium risk', risk_high: 'High risk', adDecisions: 'Approve|Needs info|Reject|Suspend',
  hubAlertNeedAlways: 'Not enabled yet. Allow notifications and location "Allow all the time" (Settings → Apps → MeetLore → Permissions → Location), then reopen the app.',
  e_verification_required: 'Verify your identity before opening a shop.', e_note_required: 'Please add a reason.', e_payments_in_app_off: 'Paying through MeetLore is not open yet.',
};

export function st(locale: 'vi' | 'en', key: SKey, vars?: Record<string, string | number>) {
  let out = (locale === 'vi' ? vi : en)[key] ?? vi[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
/** Dùng trong màn hình: `const { tt, locale } = useST()`. */
export function useST() {
  const { s } = useApp(); const locale = s.locale;
  return { locale, tt: (key: SKey, vars?: Record<string, string | number>) => st(locale, key, vars) };
}
/** Đổi mã lỗi máy chủ (ví dụ "missing_documents:id_card,photos") thành câu dễ hiểu. */
export function errText(locale: 'vi' | 'en', e: unknown) {
  const msg = e instanceof Error ? e.message : String(e); const [code, detail] = msg.split(':');
  const key = `e_${code}` as SKey;
  if (key in vi) return st(locale, key, { x: (detail ?? '').split(',').map((d) => st(locale, `doc_${d}` as SKey)).join(', ') });
  return st(locale, 'err', { x: msg });
}
export const keysVi = Object.keys(vi); export const keysEn = Object.keys(en);
