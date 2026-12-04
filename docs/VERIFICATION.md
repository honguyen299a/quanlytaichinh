# Bàn giao và xác minh — 02/12/2026

## Kết quả kiểm tra local

| Kiểm tra | Kết quả |
| --- | --- |
| NestJS production build | Thành công |
| Angular production build | Thành công, initial bundle khoảng 561 KB raw |
| Backend unit tests | 19/19 qua |
| Backend integration tests | 19/19 qua, MySQL thật + Memurai native Windows |
| Angular unit tests | 6/6 qua |
| Chrome headless UI tests | 3/3 qua, desktop 1440px và mobile 390px |
| Migrations | 3 migrations chạy thành công; revert cả 3 và re-apply trên schema test đã qua |
| Seed | 1 admin, 5 user, 3 nhóm và dữ liệu 6 tháng đã nạp |
| Đối soát tài chính | 18 accounts, 471 transactions, 6 goals, 3 group expenses, 8 debts; 0 sai lệch |
| Swagger/OpenAPI | 66 paths, bản JSON xuất tại [openapi.json](openapi.json) |
| Health endpoint | MySQL up, Redis up |
| Redis không chạy | Đã kiểm tra thông báo REDIS_CONFIGURATION_ERROR khi trỏ tới cổng không có dịch vụ |
| SMTP chưa cấu hình | Forgot-password trả 503 SMTP_CONFIGURATION_ERROR rõ ràng |
| Script Windows | 4 file PowerShell parse thành công; script start/stop Memurai kiểm tra PONG và lưu dữ liệu trên cổng riêng |
| Triển khai local | Node.js, Angular CLI, MySQL80 và Memurai.exe chạy trực tiếp; không có Dockerfile/Compose trong mã nguồn dự án |

Tổng cộng **47 ca kiểm thử tự động đã qua**. Backend integration tạo schema và queue prefix riêng cho từng lần chạy, không reset dữ liệu demo. Bộ test trình duyệt dùng API thật, đăng nhập demo, tạo/xóa một tài khoản trống, kiểm tra giao dịch, ngân sách, nhóm/công nợ, cài đặt và quản trị. Mã kiểm thử nằm ở `backend/src/**/*.spec.ts`, `backend/test/`, `frontend/src/**/*.spec.ts` và `frontend/e2e/`.

## Những quy tắc đã được kiểm tra

- Số tiền nguyên VND, Decimal ở backend, bảo toàn giá trị lớn hơn giới hạn số nguyên an toàn của JavaScript.
- Chuỗi tiền đi xuyên form/API; hiển thị VND bằng BigInt; chỉ dữ liệu đồ thị chuyển sang number.
- Thiếu số dư không ghi giao dịch; hai chi tiêu đồng thời không làm âm tài khoản không thấu chi.
- Transfer cập nhật hai tài khoản, không tăng thu/chi, idempotency và từ chối dùng lại key cho nội dung khác.
- Update/delete hoàn tác số dư cũ; refund đồng thời không vượt gốc; dữ liệu linked được bảo vệ.
- Budget 80/100/120%, dự báo, chống trùng alert.
- Nhóm kiểm tra membership/role; chia sai tổng bị từ chối, tổng rounding đúng từng VND.
- Settlement giữ chỗ số đang chờ, không thanh toán vượt nợ, chỉ creditor xác nhận, concurrent confirm giảm nợ một lần. Dispute/resolve không tự giảm nợ.
- Recurring retry/concurrency chỉ tạo một execution mỗi kỳ; có test chờ BullMQ worker hoàn thành job từ Redis thật.
- Tiết kiệm dành/rút tiền bảo toàn tổng tài sản; không rút vượt tiền dành riêng.
- Anomaly nghi trùng chỉ cảnh báo, không xóa giao dịch.
- Notification ownership, đọc/xóa, không lộ security link trong danh sách in-app.
- Email verification/reset token hết hạn hoặc đã dùng bị từ chối; reset thu hồi session.
- Refresh token rotation từ chối replay; user bị khóa không dùng tiếp access/refresh/login.
- Admin không mở giao dịch cá nhân; cảnh báo chỉ xuất hiện theo consent; rút consent thu hồi quyền; audit view không trả snapshot tài chính riêng tư.
- Template notification chỉ admin sửa, buộc giữ thông tin nghiệp vụ động.
- Session timezone MySQL là UTC; ngày nghiệp vụ theo Asia/Ho_Chi_Minh.

## Phạm vi triển khai

| Yêu cầu | Nơi triển khai |
| --- | --- |
| Thiết kế lưu riêng | SMART_EXPENSE_DESIGN.md |
| ERD và quyết định chuẩn hóa | docs/ARCHITECTURE.md |
| Schema, FK, indexes, unique, CHECK | docs/schema.sql và backend/src/database/migrations/ |
| TypeORM entities và seed | backend/src/database/ |
| Auth, RBAC, session, bảo mật tài khoản | backend/src/modules/auth/, common/http.ts |
| Accounts, categories, transfers, refunds, audit | backend/src/modules/finance/ |
| Budgets, goals, recurring, alert lifecycle | backend/src/modules/planning/ |
| Nhóm, lời mời, chia tiền, debts, settlements | backend/src/modules/groups/ |
| Anomaly, scheduler, retries, email outbox | backend/src/modules/jobs/ |
| In-app/SSE notifications | backend/src/modules/notifications/ |
| Upload avatar/hóa đơn đã xác thực | backend/src/modules/attachments/ |
| Báo cáo theo khoảng ngày và account/category/type | backend/src/modules/reports/ |
| Export CSV/Excel | transactions controller |
| Admin users, consent alerts, settings, templates, audit, jobs | backend/src/modules/admin/ |
| Dashboard user/admin, biểu đồ và form kết nối API | frontend/src/app/features/ |
| Windows local install/config/scripts | README.md, scripts/, backend/.env.example |

API và giao diện gộp một số thao tác từ thiết kế gốc: transfer nằm trong transaction; weekly/monthly/annual/custom budget dùng khoảng ngày; báo cáo theo khoảng thời gian dùng chung overview; confirm settlement chuyển thẳng từ SUBMITTED sang COMPLETED trong một transaction và có audit. Saving goal là tiền thật được dành riêng, không chỉ là bộ đếm. Thao tác nhóm lưu lịch sử, deactivate/close thay vì xóa dữ liệu tài chính. Các endpoint cụ thể được liệt kê trong [API.md](API.md).

## Điều kiện và giới hạn xác minh

- **Chưa kiểm tra gửi email tới SMTP thật**: SMTP_HOST hiện để trống. Worker/SMTP config và cơ chế outbox/retry có trong source; in-app và SSE hoạt động. Kiểm thử reset/verification xác minh token và thu hồi phiên, không chứng minh email đã tới hộp thư.
- Chưa cấu hình Telegram, PDF export hay nhiều tiền tệ; đây là các khả năng optional/tương lai trong thiết kế. Phiên bản hiện tại dùng VND.
- Báo cáo dùng bộ lọc ngày cho tuần/tháng/năm; không có hệ thống báo cáo PDF dựng sẵn. UI có hai biểu đồ dòng tiền/danh mục, tiến độ budget/goal; daily/monthly series và số dư account có trong API.
- Hóa đơn nhóm không kết nối ngân hàng hay tự thanh toán. Người nợ báo thanh toán bên ngoài; creditor xác nhận/tranh chấp/đóng tranh chấp, rồi có thể tạo yêu cầu mới sau đối chiếu.
- Giới hạn list/export được nêu trong API.md. Queue/API/worker chạy cùng tiến trình NestJS để đơn giản hóa local demo; có thể tách worker ở phiên bản mở rộng.
- Email theo cơ chế at-least-once. Có thể gửi lại sau sự cố SMTP giữa send và database commit; không tuyên bố exactly-once cho dịch vụ email bên ngoài.
- Chrome headless và screenshot đã kiểm tra. Công cụ điều khiển trình duyệt/desktop tương tác không kết nối được native pipe trong phiên này; không coi đó là xác minh bằng trình duyệt điều khiển tương tác.

## Ảnh giao diện

- [Dashboard desktop](screenshots/dashboard-desktop.png)
- [Dashboard mobile](screenshots/dashboard-mobile.png)

Ảnh được chụp từ frontend Angular kết nối dữ liệu demo MySQL thật. Fonts Be Vietnam Pro được đóng gói local bằng @fontsource.

## Chạy lại đối soát

```powershell
cd D:\cuoiky-thuhien\backend
npm run verify:data
```

Script đọc snapshot REPEATABLE READ, tính lại balance từ initial balance + ledger + transfers + phần tiền dành/rút mục tiêu, đối chiếu mục tiêu/split/debt. Script không sửa dữ liệu và trả exit code 1 nếu tìm thấy sai lệch.
