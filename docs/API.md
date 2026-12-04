# REST API — Smart Expense

Prefix `http://localhost:3000/api/v1`. Swagger trực tiếp: `/api/docs`; JSON OpenAPI `/api/docs-json` được sinh từ controller/DTO thực tế.

## Quy ước

Protected endpoints cần `Authorization: Bearer <accessToken>`. Login/register/refresh/password recovery/email verification và health là public. RBAC được kiểm tra lại từ database cho mỗi request; đổi role/khóa/revoke có hiệu lực trên access token hiện tại.

Response thành công: `{ "data": ... }`. List lớn trả `{ "data": { "items": [], "total": 0, "page": 1, "limit": 20, "pages": 0 } }`. Tiền là chuỗi decimal, ví dụ `"150000.00"`; nhập VND nguyên dưới dạng chuỗi `"150000"`. Ngày nghiệp vụ `YYYY-MM-DD`; timestamps UTC ISO.

Lỗi: `{ "error": { "status": 400, "message": "..." }, "timestamp": "..." }`. Message validation có thể là array. 400 sai dữ liệu/quy tắc, 401 cần đăng nhập, 403 thiếu quyền, 404 không có tài nguyên thuộc quyền, 409 xung đột dữ liệu/idempotency, 429 rate limit, 503 dịch vụ/cấu hình chưa sẵn sàng.

List giao dịch/alerts/notifications/admin users/audit hỗ trợ page (>=1), limit (1–100), search, order ASC/DESC. Transactions sort allowlist: date, amount, createdAt, description. Query không được phép bị DTO từ chối. Accounts/categories/goals/recurring/groups trả danh sách tài nguyên thuộc quyền; Angular phân trang client. Budget tối đa 100 mục; group detail tối đa 100 hóa đơn, 100 settlement và 50 lời mời gần nhất.

POST tài chính cần `Idempotency-Key`: chuỗi 8–100 ký tự chữ/số/_/-. Frontend tạo UUID cho mỗi form submit; tích hợp bên ngoài phải giữ nguyên key khi retry. Áp dụng transactions, refund, group expenses, settlements, goal contributions. Key giao dịch đi kèm fingerprint nội dung; key dùng cho nội dung khác trả lỗi. Update/delete kiểm tra transaction ownership và khóa tài nguyên; linked refunds/recurring executions không sửa/xóa trực tiếp.

## Endpoints thực tế

| Module | Endpoints |
| --- | --- |
| Health | GET `/health` |
| Auth | POST `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all` |
| Security | POST `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/change-password` |
| Profile | GET `/auth/me`, PATCH `/auth/profile`, GET `/auth/sessions`, DELETE `/auth/sessions/:id` |
| Accounts | GET/POST `/accounts`, GET/PATCH/DELETE `/accounts/:id` |
| Categories | GET/POST `/categories`, PATCH/DELETE `/categories/:id` (DELETE = deactivate) |
| Transactions | GET/POST `/transactions`, GET/PATCH/DELETE `/transactions/:id`, POST `/transactions/:id/refund` |
| Exports | GET `/transactions/export` (CSV), GET `/transactions/export.xlsx` |
| Budgets | GET/POST `/budgets`, GET `/budgets/forecast`, GET/PATCH/DELETE `/budgets/:id`, GET `/budgets/:id/progress` |
| Alerts | GET `/alerts`, PATCH `/alerts/:id` |
| Groups | GET/POST `/groups`, GET/PATCH `/groups/:id`, POST `/groups/:id/invitations`, POST `/groups/invitations/respond` |
| Members | PATCH/DELETE `/groups/:id/members/:userId`, POST `/groups/:id/owner` |
| Shared expenses | POST `/groups/:id/expenses`, POST `/groups/:id/expenses/:expenseId/approve` |
| Settlements | POST `/groups/:id/settlements`, PATCH `/settlements/:id` |
| Recurring | GET/POST `/recurring-transactions`, PATCH/DELETE `/recurring-transactions/:id` (DELETE = pause) |
| Saving | GET/POST `/saving-goals`, PATCH `/saving-goals/:id`, GET/POST `/saving-goals/:id/contributions` |
| Notifications | GET `/notifications`, PATCH `/notifications/read-all`, PATCH `/notifications/:id/read`, DELETE `/notifications/:id`, GET `/notifications/stream` (SSE) |
| Attachments | POST `/attachments` multipart field `file`, GET `/attachments/:id` |
| Reports | GET `/reports/overview` |
| Admin | GET `/admin/dashboard`, GET `/admin/users`, PATCH `/admin/users/:id/lock` body `{locked: true/false}` |
| Admin alerts | GET `/admin/alerts`, PATCH `/admin/alerts/:id`, PATCH `/admin/alerts/:id/assign` |
| Admin categories | POST `/admin/categories`, PATCH `/admin/categories/:id` |
| Admin configuration | GET/PATCH `/admin/system-settings` |
| Notification templates | GET/PATCH `/admin/notification-templates` |
| Admin observability | GET `/admin/audit-logs`, GET `/admin/jobs`, POST `/admin/jobs/:id/retry` |

Một số endpoint trong yêu cầu gốc là ví dụ; implementation gộp transfer vào POST transactions, report theo khoảng ngày vào overview và các thao tác alert/settlement vào PATCH trạng thái. Dùng bảng trên hoặc Swagger thay vì suy diễn đường dẫn.

## Ví dụ PowerShell

Nhập mật khẩu qua biến hoặc prompt của phiên riêng, không commit vào script. Sau login, token chỉ dùng trong bộ nhớ PowerShell:

```powershell
$loginBody = @{ email = 'user1@smart-expense.local'; password = $demoPassword } | ConvertTo-Json
$login = Invoke-RestMethod http://localhost:3000/api/v1/auth/login -Method Post -ContentType application/json -Body $loginBody
$headers = @{ Authorization = "Bearer $($login.data.accessToken)" }
$accounts = Invoke-RestMethod http://localhost:3000/api/v1/accounts -Headers $headers
$headers['Idempotency-Key'] = [guid]::NewGuid().ToString()
$body = @{
  accountId = $accounts.data[0].id
  type = 'EXPENSE'
  amount = '150000'
  description = 'Bữa trưa'
  date = '2026-12-02' # Thay ngày đã phát sinh, không dùng ngày tương lai.
} | ConvertTo-Json
Invoke-RestMethod http://localhost:3000/api/v1/transactions -Method Post -Headers $headers -ContentType application/json -Body $body
```

Transfer body thêm destinationId, type TRANSFER, không categoryId. Refund body amount/date/description. Goal contribution body accountId/amount/type DEPOSIT hoặc WITHDRAW. Settlement tạo body debtId/amount/note; creditor PATCH status CONFIRMED hoặc DISPUTED; CONFIRMED được ghi thành COMPLETED sau khi giảm nợ trong cùng commit.

Notifications SSE dùng fetch với Bearer header; không đặt token trên URL. Mỗi 5 giây stream phát `event: notifications` với `data: {"unread": ...}`. Sau mất kết nối frontend thử kết nối lại, refresh session nếu cần. Các download trả file thẳng, SSE trả stream thẳng, không có JSON envelope.
