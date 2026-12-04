# Smart Expense — Kiến trúc và hợp đồng dữ liệu

Thiết kế yêu cầu gốc: [SMART_EXPENSE_DESIGN.md](../SMART_EXPENSE_DESIGN.md).
Ứng dụng chạy trực tiếp bằng Angular CLI, NestJS, MySQL 8 và Redis tương thích 7 trên Windows. Không có thành phần triển khai qua container.

## ERD trước triển khai

```mermaid
erDiagram
  users ||--o{ sessions : authenticates
  users ||--o{ security_tokens : verifies
  users ||--o{ accounts : owns
  users ||--o{ categories : customizes
  accounts ||--o{ transactions : debits_or_credits
  accounts ||--o{ transactions : receives_transfer
  categories ||--o{ transactions : classifies
  transactions ||--o{ transactions : refunds
  users ||--o{ budgets : owns
  categories |o--o{ budgets : scopes
  expense_groups |o--o{ budgets : shares
  budgets ||--o{ alerts : triggers
  users ||--o{ alerts : receives
  users ||--o{ group_members : joins
  expense_groups ||--|{ group_members : contains
  expense_groups ||--o{ invitations : invites
  expense_groups ||--o{ group_expenses : records
  group_expenses ||--|{ expense_splits : allocates
  group_expenses ||--o{ debts : creates
  debts ||--o{ settlements : repays
  users ||--o{ recurring_rules : schedules
  recurring_rules ||--o{ recurring_executions : executes
  transactions ||--o| recurring_executions : generated
  users ||--o{ saving_goals : plans
  saving_goals ||--o{ goal_contributions : reserves
  accounts ||--o{ goal_contributions : funds
  users ||--o{ notifications : receives
  users ||--o{ attachments : uploads
  users ||--o{ audit_logs : acts
```

## Ràng buộc

- Tiền lưu `DECIMAL(18,2)`, tính bằng decimal.js; VND chỉ nhận số nguyên. API trả tiền dưới dạng chuỗi để không mất độ chính xác. Biểu đồ chuyển sang number chỉ để hiển thị.
- Mọi account, transaction, budget, goal, attachment có chủ sở hữu; kiểm tra ownership ở service. Admin không vượt qua ownership cá nhân.
- Chuyển tiền là một transaction có account nguồn và đích, khóa account theo ID tăng dần. Không ghi thêm income/expense.
- Sửa/xóa giao dịch hoàn tác tác động cũ và áp dụng tác động mới trong cùng transaction. Giao dịch đã refund hoặc do recurring tạo không cho sửa/xóa tùy tiện.
- Refund liên kết expense gốc, tổng refund không vượt expense; khóa giao dịch gốc để ngăn refund đồng thời.
- Request tạo giao dịch có `Idempotency-Key`, UNIQUE(userId, idempotencyKey), kèm fingerprint payload; cùng key với payload khác bị từ chối.
- Recurring có UNIQUE(ruleId, dueDate); khóa rule, tạo transaction, cập nhật nextDate và execution cùng commit.
- Budget tính khoảng ngày bao gồm hai đầu theo Asia/Ho_Chi_Minh; refund giảm chi tiêu; transfer bị loại. Alert UNIQUE(dedupeKey), mỗi budget/threshold chỉ phát một lần.
- Chia nhóm hỗ trợ equal/percentage/exact/shares. Dùng phương pháp phần dư lớn nhất, tổng split chính xác bằng tổng tiền. Công nợ chỉ sinh cho thành viên khác payer.
- Settlement SUBMITTED giữ chỗ số tiền nợ; chỉ creditor được confirm, confirm khóa debt và settlement, giảm remaining đúng một lần. DISPUTED trả phần giữ chỗ.
- Saving goal là tiền được dành riêng: contribution trừ balance, withdrawal cộng balance, có lịch sử riêng và không làm tăng expense/income.
- JWT 15 phút gắn session, refresh 7 ngày lưu SHA-256, rotation khóa session. Khóa user/revoke session có hiệu lực ngay trên access token.
- Outbox notification được ghi trong MySQL. Scheduler chuyển email chưa gửi qua BullMQ; retry không làm mất notification đã commit. Email đảm bảo at-least-once; SMTP không thể đảm bảo exactly-once sau sự cố giữa gửi và commit.

## Lựa chọn chuẩn hóa

Profile, preferences nằm trong users; refresh token hash nằm trong sessions. Transfer nằm trong transactions. Budget theo một category hoặc toàn bộ; nhiều category tạo nhiều budget. Budget/anomaly dùng chung alerts. Owner nhóm nằm trong group_members với role OWNER. Không tạo bảng trùng lặp chỉ để khớp danh sách gợi ý.

## Các tiến trình

Frontend và backend chạy độc lập. Backend bao gồm API, scheduler và BullMQ worker, không cần tiến trình riêng để demo. MySQL và Redis là dịch vụ local riêng. Redis không sẵn sàng sẽ làm backend dừng với thông báo REDIS_CONFIGURATION_ERROR. `synchronize=false`, chỉ thay đổi schema bằng migration.
