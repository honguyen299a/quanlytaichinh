# MASTER PROMPT – SMART EXPENSE
## Personal & Group Expense Management System

Bạn là Senior Software Architect, Senior Fullstack Developer, Backend Engineer, Database Designer và UI/UX Designer.

Hãy phân tích, thiết kế và xây dựng một hệ thống web hoàn chỉnh có tên:

**SMART EXPENSE – HỆ THỐNG QUẢN LÝ CHI TIÊU CÁ NHÂN VÀ NHÓM THÔNG MINH**

Đây là một hệ thống quản lý tài chính cá nhân và nhóm, có nghiệp vụ thực tế, không phải ứng dụng CRUD cơ bản.

Mục tiêu là xây dựng một sản phẩm có thể sử dụng thực tế, có kiến trúc tốt, database chặt chẽ, xử lý nghiệp vụ chính xác, giao diện chuyên nghiệp và khả năng mở rộng.

**YÊU CẦU BẮT BUỘC: KHÔNG SỬ DỤNG DOCKER, KHÔNG DOCKER COMPOSE, KHÔNG CONTAINER.**

Toàn bộ hệ thống phải chạy trực tiếp trên máy tính Windows 10/11.

---

# 1. TECHNOLOGY STACK

## 1.1 Frontend

Sử dụng:

- Angular.
- TypeScript.
- Angular Material.
- SCSS.
- RxJS.
- Angular Signals.
- Chart.js.
- ng2-charts.
- Reactive Forms.
- Angular Router.
- Lazy Loading.
- HTTP Interceptors.
- Route Guards.

Yêu cầu:

- Component Architecture rõ ràng.
- Tái sử dụng component.
- Phân chia feature modules.
- Responsive Design.
- Quản lý trạng thái hợp lý.
- Không viết toàn bộ logic vào component.
- Có loading, empty, error và success states.

## 1.2 Backend

Sử dụng:

- Node.js LTS.
- NestJS.
- TypeScript.
- RESTful API.
- MySQL 8.
- TypeORM.
- Redis.
- BullMQ.
- JWT Authentication.
- Refresh Token.
- RBAC.
- class-validator.
- class-transformer.
- Swagger / OpenAPI.
- Jest.
- Supertest.

Yêu cầu:

- Modular Architecture.
- DTO Validation.
- Global Exception Filter.
- Authentication Guards.
- Authorization Guards.
- Custom Decorators.
- Logging.
- Database Transactions.
- Pagination.
- Filtering.
- Sorting.
- API Versioning.

## 1.3 Database

Sử dụng MySQL 8 cài đặt trực tiếp trên máy.

Quản lý bằng:

- MySQL Workbench hoặc DBeaver.
- TypeORM Migration.
- TypeORM Entities.
- Database Seeder.

Không sử dụng SQLite thay thế MySQL trong môi trường chính.

## 1.4 Background Jobs

Sử dụng:

- Redis cài trực tiếp trên máy.
- BullMQ.
- NestJS Schedule.

Các nhiệm vụ:

- Kiểm tra ngân sách.
- Tạo giao dịch định kỳ.
- Nhắc thanh toán.
- Kiểm tra mục tiêu tiết kiệm.
- Phát hiện giao dịch bất thường.
- Gửi notification.
- Xử lý email.
- Retry failed jobs.

## 1.5 Notification

Hỗ trợ:

- In-App Notification.
- Email Notification.
- WebSocket hoặc SSE cho cập nhật realtime.
- Optional Telegram Notification.

## 1.6 Development Environment

Tuyệt đối không sử dụng:

- Docker.
- Docker Compose.
- Dockerfile.
- Container.
- Kubernetes.

Toàn bộ dự án chạy trực tiếp bằng Node.js, Angular CLI, MySQL và Redis trên Windows.

---

# 2. PROJECT OBJECTIVES

Smart Expense giải quyết các vấn đề:

- Không biết tiền đã được chi vào đâu.
- Không kiểm soát được ngân sách.
- Không phát hiện kịp thời việc chi tiêu quá mức.
- Khó quản lý nhiều tài khoản tiền.
- Khó chia sẻ chi tiêu với gia đình và bạn bè.
- Khó theo dõi các khoản nợ.
- Quên các khoản thanh toán định kỳ.
- Không có báo cáo tài chính trực quan.
- Không có cảnh báo khi xuất hiện các giao dịch bất thường.

Hệ thống phải cung cấp giải pháp quản lý toàn diện cho những vấn đề trên.

Ngôn ngữ giao diện mặc định: Tiếng Việt.

Tiền tệ mặc định: VND.

Định dạng tiền tệ: 1.000.000 VNĐ.

Timezone mặc định: Asia/Ho_Chi_Minh.

Có khả năng mở rộng nhiều loại tiền tệ trong tương lai.

---

# 3. USER ROLES & PERMISSION

Thiết kế hệ thống phân quyền gồm:

## 3.1 User

Có thể:

- Quản lý profile.
- Quản lý tài khoản tiền.
- Quản lý giao dịch.
- Quản lý thu nhập.
- Quản lý chi tiêu.
- Quản lý ngân sách.
- Quản lý danh mục.
- Quản lý mục tiêu tiết kiệm.
- Quản lý giao dịch định kỳ.
- Tạo nhóm chi tiêu.
- Tham gia nhóm.
- Chia hóa đơn.
- Theo dõi khoản nợ.
- Thanh toán khoản nợ.
- Xem báo cáo.
- Nhận notification.
- Cấu hình cảnh báo cá nhân.

## 3.2 Group Owner

Có quyền:

- Tạo nhóm.
- Mời thành viên.
- Xóa thành viên.
- Phân quyền thành viên.
- Quản lý ngân sách nhóm.
- Quản lý giao dịch nhóm.
- Thiết lập giới hạn chi tiêu.
- Yêu cầu phê duyệt chi tiêu.
- Xem báo cáo nhóm.
- Quản lý công nợ.
- Chuyển quyền sở hữu nhóm.
- Đóng nhóm.

## 3.3 Group Admin

Có thể:

- Quản lý thành viên theo quyền được cấp.
- Theo dõi giao dịch nhóm.
- Quản lý ngân sách nhóm.
- Hỗ trợ xử lý công nợ.
- Xem báo cáo nhóm.

Không được tự ý thay đổi quyền sở hữu của Group Owner.

## 3.4 Group Member

Có thể:

- Xem dữ liệu được chia sẻ trong nhóm.
- Tạo giao dịch nhóm theo permission.
- Xem khoản nợ của bản thân.
- Gửi xác nhận thanh toán.
- Nhận thông báo nhóm.

## 3.5 System Admin

Có thể:

- Quản lý người dùng.
- Khóa / mở khóa tài khoản.
- Quản lý danh mục mặc định.
- Quản lý cấu hình hệ thống.
- Theo dõi cảnh báo hệ thống.
- Theo dõi các cảnh báo tài chính theo policy.
- Xử lý cảnh báo.
- Theo dõi Background Jobs.
- Xem Audit Logs.
- Quản lý Notification Templates.
- Xem Dashboard tổng quan.

**Quy tắc bảo mật:** Admin không được mặc định xem toàn bộ giao dịch tài chính riêng tư của người dùng. Chỉ được xem dữ liệu tổng hợp, dữ liệu cảnh báo được phép truy cập và dữ liệu cần thiết theo quyền được cấp.

---

# 4. AUTHENTICATION & ACCOUNT SECURITY

Triển khai:

- Register.
- Login.
- Logout.
- Refresh Token.
- Forgot Password.
- Reset Password.
- Email Verification.
- Change Password.
- Update Profile.
- Upload Avatar.
- Session Management.
- Logout All Devices.

Yêu cầu bảo mật:

- Hash password bằng Argon2 hoặc bcrypt.
- JWT Access Token.
- Refresh Token Rotation.
- Token expiration.
- Rate limiting.
- Login attempt limitation.
- Password reset token expiration.
- RBAC.
- Ownership validation.
- Chống IDOR.
- Chống SQL Injection.
- Input validation.
- Không lưu plaintext password.
- Không trả thông tin nhạy cảm trong API.
- Không lưu token hoặc password vào logs.

---

# 5. PERSONAL ACCOUNT MANAGEMENT

Người dùng có thể tạo nhiều tài khoản tài chính.

Các loại:

- Cash.
- Bank Account.
- E-Wallet.
- Savings Account.
- Credit Card.

Thông tin:

- ID.
- Name.
- Type.
- Currency.
- Initial Balance.
- Current Balance.
- Icon.
- Color.
- Description.
- Status.
- Created At.
- Updated At.

Nghiệp vụ:

1. Tạo tài khoản.
2. Cập nhật tài khoản.
3. Xóa tài khoản khi đủ điều kiện.
4. Ẩn tài khoản.
5. Đóng tài khoản.
6. Chuyển tiền giữa các tài khoản.
7. Xem lịch sử giao dịch.
8. Theo dõi biến động số dư.

Business Rules:

- Không cho phép giao dịch trên tài khoản đã đóng.
- Không xóa tài khoản đang chứa dữ liệu tài chính mà không có phương án xử lý.
- Không cho phép số dư âm nếu tài khoản không hỗ trợ overdraft.
- Chuyển tiền phải cập nhật đồng thời tài khoản nguồn và tài khoản đích.
- Transfer không được tính thành income hoặc expense.
- Các thao tác tài chính phải có Database Transaction.
- Phải xử lý đồng thời khi nhiều giao dịch cập nhật cùng tài khoản.

---

# 6. TRANSACTION MANAGEMENT

Đây là module cốt lõi.

## Transaction Types

- INCOME.
- EXPENSE.
- TRANSFER.
- REFUND.

Thông tin:

- ID.
- User ID.
- Account ID.
- Category ID.
- Transaction Type.
- Amount.
- Currency.
- Description.
- Transaction Date.
- Payment Method.
- Merchant.
- Location.
- Tags.
- Receipt Image.
- Status.
- Group ID.
- Recurring ID.
- Created By.
- Updated By.
- Created At.
- Updated At.

Chức năng:

- Tạo giao dịch.
- Chỉnh sửa giao dịch.
- Xóa giao dịch.
- Xem chi tiết.
- Tìm kiếm.
- Lọc theo thời gian.
- Lọc theo loại.
- Lọc theo danh mục.
- Lọc theo tài khoản.
- Lọc theo số tiền.
- Lọc theo nhóm.
- Upload hóa đơn.
- Thêm ghi chú.
- Export Excel/CSV.

Business Logic:

- Amount phải lớn hơn 0.
- Expense làm giảm balance.
- Income làm tăng balance.
- Transfer không ảnh hưởng tổng thu nhập và chi tiêu.
- Refund phải xử lý liên kết giao dịch gốc khi phù hợp.
- Update Transaction phải hoàn lại tác động cũ trước khi áp dụng tác động mới.
- Delete Transaction phải khôi phục số dư chính xác.
- Không cho phép chỉnh sửa dữ liệu không thuộc quyền sở hữu.
- Phải ghi Audit Log.

Sử dụng Decimal cho dữ liệu tiền tệ, tuyệt đối không sử dụng Float để lưu tiền.

---

# 7. CATEGORY MANAGEMENT

Danh mục mặc định:

## Expense

- Ăn uống.
- Đi lại.
- Mua sắm.
- Nhà ở.
- Hóa đơn.
- Sức khỏe.
- Giáo dục.
- Giải trí.
- Du lịch.
- Chăm sóc cá nhân.
- Bảo hiểm.
- Khác.

## Income

- Lương.
- Thưởng.
- Freelance.
- Đầu tư.
- Quà tặng.
- Khác.

Chức năng:

- Create.
- Read.
- Update.
- Delete.
- Custom Category.
- Parent Category.
- Child Category.
- Icon.
- Color.
- Category Statistics.

Không cho phép xóa danh mục hệ thống đang được sử dụng. Ưu tiên deactivate.

---

# 8. SMART BUDGET MANAGEMENT

Đây là module quan trọng nhất về nghiệp vụ.

## 8.1 Budget Types

- Monthly Budget.
- Weekly Budget.
- Category Budget.
- Overall Budget.
- Group Budget.
- Custom Budget.

Ví dụ:

Người dùng tạo ngân sách tháng 12/2026:

- Tổng ngân sách: 10.000.000 VNĐ.
- Ăn uống: 3.000.000 VNĐ.
- Mua sắm: 2.000.000 VNĐ.
- Đi lại: 1.000.000 VNĐ.
- Giải trí: 1.000.000 VNĐ.
- Các danh mục khác: 3.000.000 VNĐ.

## 8.2 Budget Tracking

Tính:

- Total Budget.
- Spent Amount.
- Remaining Amount.
- Percentage Used.
- Average Daily Spending.
- Projected Spending.
- Estimated Remaining Days.

## 8.3 Budget Alert Engine

Mặc định:

- 50%: INFO.
- 80%: WARNING.
- 100%: EXCEEDED.
- 120%: CRITICAL.

Các ngưỡng phải cấu hình được.

Khi đạt 80%:

- Tạo notification.
- Hiển thị cảnh báo trên Dashboard.
- Gợi ý kiểm soát chi tiêu.

Khi đạt 100%:

- Cảnh báo vượt ngân sách.
- Hiển thị số tiền vượt.
- Cập nhật trạng thái budget.

Khi đạt 120%:

- Tạo Critical Alert.
- Gửi notification mức cao.
- Nếu là ngân sách nhóm, thông báo Group Owner.
- Admin nhận cảnh báo tổng hợp nếu policy cho phép.

Không tạo cảnh báo trùng cho cùng một threshold trong cùng kỳ ngân sách.

## 8.4 Budget Forecast

Tính toán dự đoán chi tiêu cuối kỳ:

Projected Spending = Average Daily Spending × Total Days.

Ví dụ:

Đã chi 4.000.000 VNĐ trong 10 ngày.

Trung bình: 400.000 VNĐ/ngày.

Dự kiến tháng 30 ngày: 12.000.000 VNĐ.

Ngân sách: 10.000.000 VNĐ.

Cảnh báo:

"Với tốc độ chi tiêu hiện tại, bạn có thể vượt ngân sách khoảng 2.000.000 VNĐ."

Phải ghi rõ đây là dự đoán, không phải kết quả chắc chắn.

---

# 9. EXPENSE ANOMALY DETECTION

Xây dựng Rule-Based Anomaly Detection Engine.

Không bắt buộc Machine Learning.

## Rule 1: Large Transaction

Phát hiện giao dịch có số tiền lớn bất thường so với cấu hình hoặc lịch sử giao dịch của người dùng.

## Rule 2: Spending Spike

Nếu chi tiêu trong ngày tăng mạnh so với mức trung bình, tạo cảnh báo.

## Rule 3: Duplicate Transaction

Phát hiện giao dịch có:

- Cùng tài khoản.
- Cùng số tiền.
- Cùng thời gian gần nhau.
- Cùng merchant hoặc mô tả tương tự.

Chỉ đánh dấu nghi ngờ, không tự động xóa.

## Rule 4: Category Spending Increase

Phát hiện danh mục tăng chi tiêu mạnh so với kỳ trước.

## Rule 5: Low Balance Risk

Phát hiện giao dịch có thể khiến số dư tài khoản thấp hơn ngưỡng cảnh báo.

## Severity

- INFO.
- LOW.
- MEDIUM.
- HIGH.
- CRITICAL.

## Alert Lifecycle

NEW → ACKNOWLEDGED → INVESTIGATING → RESOLVED / IGNORED.

Thông tin Alert:

- Alert ID.
- Alert Type.
- Severity.
- User ID.
- Related Transaction.
- Related Budget.
- Description.
- Created At.
- Acknowledged At.
- Resolved At.
- Resolution Note.

Phải có:

- Deduplication.
- Cooldown.
- Configurable Threshold.
- Audit Log.
- Alert History.

---

# 10. GROUP EXPENSE MANAGEMENT

Cho phép tạo nhóm:

- Gia đình.
- Bạn bè.
- Du lịch.
- Ở chung.
- Tổ chức sự kiện.

Chức năng:

- Create Group.
- Update Group.
- Delete Group.
- Invite Member.
- Accept Invitation.
- Reject Invitation.
- Remove Member.
- Leave Group.
- Change Owner.
- Group Settings.
- Group Budget.
- Group Transaction.

Invitation có:

- Token.
- Expiration.
- Status.
- Invited By.
- Invited Email.

Group Roles:

- OWNER.
- ADMIN.
- MEMBER.

## Group Expense

Thông tin:

- Người trả tiền.
- Tổng số tiền.
- Danh mục.
- Mô tả.
- Thời gian.
- Danh sách thành viên.
- Phương thức chia.

Các phương thức:

1. Equal Split.
2. Percentage Split.
3. Exact Amount Split.
4. Shares Split.

Ví dụ:

A trả 900.000 VNĐ cho 3 người.

Mỗi người chịu 300.000 VNĐ.

Hệ thống phải tạo nghĩa vụ thanh toán tương ứng.

Tổng tiền phân chia phải bằng chính xác số tiền giao dịch. Xử lý rounding chính xác đến đơn vị tiền tệ.

---

# 11. DEBT & SETTLEMENT MANAGEMENT

Quản lý công nợ giữa các thành viên.

Ví dụ:

A trả 900.000 VNĐ.

B nợ A: 300.000 VNĐ.

C nợ A: 300.000 VNĐ.

Chức năng:

- Xem ai nợ ai.
- Xem tổng số tiền nợ.
- Tạo yêu cầu thanh toán.
- Xác nhận thanh toán.
- Từ chối thanh toán.
- Tranh chấp.
- Lịch sử thanh toán.
- Nhắc nợ.
- Thống kê công nợ.

Settlement Workflow:

PENDING → SUBMITTED → CONFIRMED → COMPLETED.

Tranh chấp:

PENDING → DISPUTED → RESOLVED.

Không cho phép thanh toán vượt số nợ thực tế.

Có thể triển khai Debt Simplification để tối ưu số lượng giao dịch thanh toán trong nhóm.

---

# 12. RECURRING TRANSACTIONS

Quản lý giao dịch định kỳ:

- Tiền nhà.
- Tiền điện.
- Tiền nước.
- Internet.
- Subscription.
- Lương.
- Khoản trả góp.

Frequency:

- Daily.
- Weekly.
- Monthly.
- Yearly.
- Custom.

Thông tin:

- Amount.
- Category.
- Account.
- Description.
- Start Date.
- End Date.
- Frequency.
- Next Execution Date.
- Status.
- Reminder.

Scheduler Workflow:

1. Tìm giao dịch đến hạn.
2. Kiểm tra trạng thái.
3. Kiểm tra kỳ hiện tại đã được thực thi chưa.
4. Tạo transaction.
5. Cập nhật balance.
6. Cập nhật ngày chạy tiếp theo.
7. Gửi notification.
8. Ghi execution log.

Bắt buộc có Idempotency để tránh tạo giao dịch trùng khi job retry.

---

# 13. SAVING GOALS

Quản lý mục tiêu tiết kiệm:

- Mua laptop.
- Mua xe.
- Du lịch.
- Quỹ dự phòng.
- Mục tiêu cá nhân.

Thông tin:

- Goal Name.
- Target Amount.
- Current Amount.
- Start Date.
- Target Date.
- Priority.
- Status.

Business Logic:

- Tính tiến độ.
- Tính số tiền còn thiếu.
- Tính mức tiết kiệm mỗi tháng.
- Theo dõi đóng góp.
- Theo dõi rút tiền.
- Cảnh báo mục tiêu có nguy cơ không đạt.
- Hoàn thành khi đạt mục tiêu.
- Notification ở 25%, 50%, 75%, 100%.

---

# 14. NOTIFICATION SYSTEM

Các loại notification:

- Budget Warning.
- Budget Exceeded.
- Critical Budget.
- Large Transaction.
- Duplicate Transaction.
- Spending Spike.
- Group Invitation.
- Group Expense.
- Settlement Reminder.
- Settlement Completed.
- Recurring Transaction.
- Saving Goal Milestone.
- Saving Goal Risk.
- Account Security.
- System Notification.

Chức năng:

- Mark as Read.
- Mark as Unread.
- Mark All as Read.
- Delete.
- Filter.
- Notification Preferences.
- Quiet Hours.

Hỗ trợ:

- In-App.
- Email.
- WebSocket hoặc SSE.

Phải tránh gửi notification trùng lặp.

---

# 15. ADMIN DASHBOARD

Thiết kế Admin Dashboard riêng biệt.

## Overview

- Total Users.
- Active Users.
- Locked Users.
- Total Groups.
- Total Alerts.
- High Alerts.
- Critical Alerts.
- Pending Tasks.
- Background Job Failures.

## Alert Management

Admin xem:

- Budget Alerts theo policy.
- System Alerts.
- Suspicious Activity.
- Job Failures.
- Security Alerts.

Admin có thể:

- View Alert.
- Acknowledge.
- Assign.
- Add Internal Note.
- Resolve.
- Escalate.
- Dismiss theo policy.

## User Management

- User List.
- Search.
- Filter.
- User Detail.
- Lock.
- Unlock.
- Activity History theo quyền.

## System Settings

- Budget Threshold.
- Anomaly Threshold.
- Notification Cooldown.
- Recurring Job Settings.
- Email Settings.
- Default Categories.
- System Configuration.

Mọi thao tác quản trị quan trọng phải ghi Audit Log.

---

# 16. USER DASHBOARD

Thiết kế dashboard trực quan.

## Summary Cards

- Tổng số dư.
- Thu nhập tháng này.
- Chi tiêu tháng này.
- Ngân sách còn lại.
- Tiền tiết kiệm.
- Tỷ lệ tiết kiệm.

## Charts

- Income vs Expense.
- Expense by Category.
- Daily Spending.
- Monthly Spending.
- Budget Usage.
- Account Balance.
- Group Spending.

## Other Sections

- Recent Transactions.
- Upcoming Recurring.
- Budget Alerts.
- Saving Goals.
- Spending Insights.
- Group Activities.
- Notifications.

Spending Insights phải được tính từ dữ liệu thực.

Ví dụ:

- Chi tiêu ăn uống tăng 18% so với tháng trước.
- Ngân sách mua sắm đã sử dụng 85%.
- Trung bình chi tiêu 230.000 VNĐ/ngày.
- Dự kiến vượt ngân sách khoảng 1.200.000 VNĐ.

Không hardcode insight giả.

---

# 17. REPORT & ANALYTICS

Các loại báo cáo:

- Weekly Report.
- Monthly Report.
- Annual Report.
- Income Report.
- Expense Report.
- Category Report.
- Account Report.
- Group Report.
- Budget Report.
- Saving Report.

Bộ lọc:

- Date Range.
- Account.
- Category.
- Transaction Type.
- Group.
- Amount Range.

Analytics:

- Total Income.
- Total Expense.
- Net Cash Flow.
- Saving Rate.
- Average Daily Expense.
- Highest Spending Category.
- Month-over-Month Comparison.
- Budget Utilization.

Export:

- CSV.
- Excel.
- Optional PDF.

Đảm bảo dữ liệu xuất ra tuân thủ quyền truy cập.

---

# 18. AUDIT LOG

Lưu lịch sử:

- Login.
- Logout.
- Create Transaction.
- Update Transaction.
- Delete Transaction.
- Transfer.
- Budget Changes.
- Group Management.
- Settlement.
- Admin Actions.
- Security Actions.
- Configuration Changes.

Thông tin:

- Actor ID.
- Action.
- Entity Type.
- Entity ID.
- Before Data.
- After Data.
- IP Address.
- User Agent.
- Created At.

Không lưu password, token hoặc secrets.

Audit Log không được cho user thông thường sửa hoặc xóa.

---

# 19. DATABASE DESIGN

Thiết kế ERD trước khi triển khai.

Các bảng chính:

- users.
- user_profiles.
- refresh_tokens.
- user_sessions.
- accounts.
- transactions.
- transaction_transfers.
- categories.
- budgets.
- budget_categories.
- budget_alerts.
- anomaly_alerts.
- groups.
- group_members.
- group_invitations.
- group_transactions.
- group_transaction_splits.
- debts.
- settlements.
- recurring_transactions.
- recurring_executions.
- saving_goals.
- saving_goal_contributions.
- notifications.
- notification_preferences.
- attachments.
- audit_logs.
- system_settings.
- admin_notes.

Yêu cầu:

- Foreign Keys.
- Indexes.
- Unique Constraints.
- Decimal cho tiền.
- Timestamps.
- Soft Delete phù hợp.
- Transaction Consistency.
- Migration.
- Seed Data.

Phải mô tả rõ quan hệ 1-N, N-N và các ràng buộc dữ liệu.

Không tạo bảng dư thừa hoặc lưu trùng dữ liệu không cần thiết.

---

# 20. REST API DESIGN

API Prefix:

/api/v1

Các module:

- Auth.
- Users.
- Accounts.
- Transactions.
- Categories.
- Budgets.
- Alerts.
- Anomaly Detection.
- Groups.
- Group Transactions.
- Settlements.
- Recurring Transactions.
- Saving Goals.
- Notifications.
- Reports.
- Admin.
- Audit Logs.
- System Settings.

Ví dụ:

## Authentication

POST /auth/register

POST /auth/login

POST /auth/logout

POST /auth/refresh

POST /auth/forgot-password

POST /auth/reset-password

## Accounts

GET /accounts

POST /accounts

GET /accounts/:id

PATCH /accounts/:id

DELETE /accounts/:id

POST /accounts/:id/transfer

## Transactions

GET /transactions

POST /transactions

GET /transactions/:id

PATCH /transactions/:id

DELETE /transactions/:id

POST /transactions/:id/refund

GET /transactions/export

## Budgets

GET /budgets

POST /budgets

GET /budgets/:id

PATCH /budgets/:id

DELETE /budgets/:id

GET /budgets/:id/progress

GET /budgets/forecast

## Alerts

GET /alerts

GET /alerts/:id

PATCH /alerts/:id/acknowledge

PATCH /alerts/:id/resolve

PATCH /alerts/:id/ignore

## Groups

GET /groups

POST /groups

GET /groups/:id

PATCH /groups/:id

POST /groups/:id/invitations

GET /groups/:id/members

## Settlements

GET /groups/:id/settlements

POST /groups/:id/settlements

PATCH /settlements/:id/confirm

PATCH /settlements/:id/dispute

## Recurring

GET /recurring-transactions

POST /recurring-transactions

PATCH /recurring-transactions/:id

DELETE /recurring-transactions/:id

## Saving Goals

GET /saving-goals

POST /saving-goals

PATCH /saving-goals/:id

POST /saving-goals/:id/contributions

## Notifications

GET /notifications

PATCH /notifications/:id/read

PATCH /notifications/read-all

DELETE /notifications/:id

## Reports

GET /reports/overview

GET /reports/monthly

GET /reports/category

GET /reports/cash-flow

GET /reports/group

## Admin

GET /admin/dashboard

GET /admin/users

PATCH /admin/users/:id/lock

PATCH /admin/users/:id/unlock

GET /admin/alerts

PATCH /admin/alerts/:id/assign

PATCH /admin/alerts/:id/resolve

GET /admin/audit-logs

GET /admin/system-settings

PATCH /admin/system-settings

Tất cả API phải có:

- Authentication.
- Authorization.
- DTO Validation.
- Pagination.
- Filtering.
- Sorting.
- Error Handling.
- Swagger Documentation.
- Response Format thống nhất.

---

# 21. FRONTEND UI/UX DESIGN

Phong cách:

Modern Fintech Dashboard.

Màu sắc:

- Primary: #16A34A.
- Secondary: #0F172A.
- Background: #F8FAFC.
- Success: #16A34A.
- Warning: #F59E0B.
- Danger: #DC2626.
- Info: #2563EB.

Font: Be Vietnam Pro.

## User Layout

- Sidebar.
- Topbar.
- Main Content.
- Notification Center.
- User Profile.

## User Pages

1. Login.
2. Register.
3. Forgot Password.
4. Dashboard.
5. Transactions.
6. Transaction Detail.
7. Accounts.
8. Account Detail.
9. Categories.
10. Budgets.
11. Budget Detail.
12. Budget Forecast.
13. Alerts.
14. Groups.
15. Group Detail.
16. Group Members.
17. Group Transactions.
18. Debt & Settlements.
19. Recurring Transactions.
20. Saving Goals.
21. Reports.
22. Notifications.
23. Profile.
24. Settings.

## Admin Pages

1. Admin Dashboard.
2. User Management.
3. User Detail.
4. Alert Management.
5. Alert Detail.
6. System Categories.
7. System Configuration.
8. Audit Logs.
9. System Activity.
10. Job Monitoring.

## UI Requirements

- Không sử dụng giao diện CRUD sơ sài.
- Dashboard phải có bố cục trực quan.
- Table có sorting và pagination.
- Có search và filter.
- Có confirmation dialog.
- Có loading skeleton.
- Có empty states.
- Có error states.
- Có toast.
- Có form validation.
- Có responsive layout.
- Có severity badges.
- Có chart tooltip.
- Có notification dropdown.
- Có mobile navigation.

Tất cả button phải hoạt động thật.

Tất cả form phải kết nối API.

Không sử dụng mock data trong các màn hình chính khi backend đã có dữ liệu.

---

# 22. BACKGROUND JOBS & SCHEDULER

Xây dựng các job thực tế.

## Budget Monitoring

- Theo dõi ngân sách.
- Kiểm tra threshold.
- Tạo alert.
- Dự báo vượt ngân sách.
- Tránh duplicate.

## Recurring Execution

- Tìm giao dịch đến hạn.
- Tạo transaction.
- Cập nhật balance.
- Retry khi lỗi.
- Idempotency.

## Settlement Reminder

- Kiểm tra công nợ.
- Nhắc thanh toán.
- Không spam notification.

## Saving Goal Monitoring

- Kiểm tra tiến độ.
- Phát hiện nguy cơ không đạt.
- Gửi nhắc nhở.

## Anomaly Detection

- Kiểm tra giao dịch mới.
- Phát hiện spike.
- Phát hiện duplicate.
- Tạo alert.

## Notification Worker

- Xử lý email.
- Xử lý notification.
- Retry.
- Failed Job Handling.

Mỗi job phải có:

- Logging.
- Retry Policy.
- Idempotency.
- Error Handling.
- Monitoring.

---

# 23. SECURITY & DATA CONSISTENCY

Bắt buộc kiểm tra:

1. User chỉ truy cập tài nguyên thuộc quyền của mình.
2. Group Member chỉ truy cập dữ liệu nhóm được phép.
3. Group Owner có quyền quản lý nhóm.
4. Admin truy cập theo policy.
5. Không cho phép transfer vượt số dư nếu không hỗ trợ overdraft.
6. Không cho phép settlement vượt công nợ.
7. Không cho phép chia tiền sai tổng.
8. Không tạo recurring transaction duplicate.
9. Không tạo alert duplicate.
10. Transfer không được tính thành income/expense.
11. Update/Delete transaction phải cập nhật balance đúng.
12. Refund phải xử lý đúng nghiệp vụ.
13. Budget phải tính đúng kỳ.
14. Có xử lý concurrency.
15. Có audit trail.
16. Có idempotency cho thao tác tài chính quan trọng.
17. Dùng Database Transaction.
18. Không dùng Floating Point cho tiền.

---

# 24. TESTING

Sử dụng Jest và Supertest.

## Unit Tests

- Authentication Service.
- Transaction Service.
- Balance Calculation.
- Transfer.
- Budget Calculation.
- Budget Alert Engine.
- Budget Forecast.
- Anomaly Detection.
- Group Split.
- Settlement.
- Recurring Transaction.
- Saving Goal.

## Integration Tests

- Authentication API.
- Account API.
- Transaction API.
- Budget API.
- Group API.
- Settlement API.
- Notification API.
- Admin API.

## Important Test Cases

- Expense vượt số dư.
- Transfer không đủ tiền.
- Transfer cập nhật hai tài khoản.
- Update transaction không làm sai balance.
- Refund.
- Budget đạt 80%.
- Budget đạt 100%.
- Budget đạt 120%.
- Duplicate alert.
- Duplicate recurring execution.
- Group split sai tổng tiền.
- Settlement vượt công nợ.
- User truy cập dữ liệu người khác.
- Admin khóa tài khoản.
- User bị khóa không thể tiếp tục sử dụng.
- Concurrency khi nhiều giao dịch cùng lúc.

---

# 25. SEED DATA

Tạo dữ liệu demo có tính thực tế.

Bao gồm:

- 1 Admin.
- 5 User.
- 3 Groups.
- Nhiều Accounts.
- Default Categories.
- Transactions trong 6 tháng.
- Monthly Budgets.
- Budget Alerts.
- Anomaly Alerts.
- Group Transactions.
- Settlements.
- Recurring Transactions.
- Saving Goals.
- Notifications.

Seed data phải đảm bảo:

- Dashboard có dữ liệu.
- Chart có dữ liệu.
- Có budget 50%, 80%, 100%, 120%.
- Có giao dịch bất thường.
- Có nhóm hoạt động.
- Có khoản nợ.
- Có mục tiêu tiết kiệm.
- Có recurring transactions.

Dữ liệu phải nhất quán với balance thực tế.

Cung cấp tài khoản demo và hướng dẫn đăng nhập.

Không dùng tài khoản hoặc mật khẩu production trong seed.

---

# 26. PROJECT STRUCTURE

## Frontend

src/
  app/
    core/
      auth/
      guards/
      interceptors/
      services/
    shared/
      components/
      directives/
      pipes/
      models/
    features/
      dashboard/
      transactions/
      accounts/
      categories/
      budgets/
      alerts/
      groups/
      settlements/
      recurring/
      saving-goals/
      reports/
      notifications/
      profile/
      settings/
      admin/
    layout/
    app.routes.ts

## Backend

src/
  common/
    decorators/
    guards/
    interceptors/
    filters/
    pipes/
    utils/
  config/
  database/
    migrations/
    seeds/
  modules/
    auth/
    users/
    accounts/
    transactions/
    categories/
    budgets/
    alerts/
    anomaly-detection/
    groups/
    group-transactions/
    settlements/
    recurring-transactions/
    saving-goals/
    notifications/
    reports/
    admin/
    audit-logs/
    system-settings/
    scheduler/
    jobs/
  main.ts
  app.module.ts

Có thể điều chỉnh cấu trúc để tối ưu kiến trúc, nhưng phải đảm bảo modularity và maintainability.

---

# 27. LOCAL INSTALLATION & EXECUTION

**Không sử dụng Docker dưới bất kỳ hình thức nào.**

Yêu cầu hướng dẫn chạy trên Windows 10/11.

## Cài đặt môi trường

Cần cài:

1. Node.js LTS.
2. Angular CLI.
3. MySQL 8.
4. MySQL Workbench hoặc DBeaver.
5. Redis thông qua Memurai hoặc WSL2.
6. Git.
7. Visual Studio Code.

## Database

Tạo database:

smart_expense

Cấu hình:

- Host: localhost.
- Port: 3306.
- Database: smart_expense.

## Redis

Cài và chạy Redis trực tiếp trên máy.

Cấu hình:

- Host: localhost.
- Port: 6379.

Không yêu cầu Docker Desktop.

## Backend

Tạo file `.env.example`.

Cấu hình các biến:

NODE_ENV

PORT

DATABASE_HOST

DATABASE_PORT

DATABASE_USERNAME

DATABASE_PASSWORD

DATABASE_NAME

JWT_SECRET

JWT_REFRESH_SECRET

REDIS_HOST

REDIS_PORT

SMTP_HOST

SMTP_PORT

SMTP_USER

SMTP_PASSWORD

FRONTEND_URL

Chạy:

npm install

npm run migration:run

npm run seed

npm run start:dev

## Frontend

Chạy:

npm install

ng serve

Mặc định:

Frontend: http://localhost:4200

Backend: http://localhost:3000

Swagger: http://localhost:3000/api/docs

## Required Scripts

Backend:

- npm run start:dev
- npm run build
- npm run start:prod
- npm run migration:run
- npm run migration:revert
- npm run seed
- npm run test
- npm run test:e2e

Frontend:

- npm start
- npm run build
- npm test

---

# 28. DELIVERABLES

Bàn giao đầy đủ:

1. Source Code Angular.
2. Source Code NestJS.
3. Database Schema.
4. ERD.
5. TypeORM Entities.
6. Migration.
7. Seed Data.
8. REST API.
9. Swagger.
10. Authentication.
11. RBAC.
12. Business Logic.
13. Background Jobs.
14. Scheduler.
15. Notification System.
16. User Dashboard.
17. Admin Dashboard.
18. Charts.
19. Reports.
20. Audit Logs.
21. Unit Tests.
22. Integration Tests.
23. `.env.example`.
24. README.
25. Hướng dẫn cài đặt trên Windows.
26. Hướng dẫn chạy local.
27. Tài khoản demo.
28. Hướng dẫn sử dụng từng module.

Không tạo Dockerfile.

Không tạo docker-compose.yml.

Không yêu cầu Docker Desktop.

Không sử dụng container.

---

# 29. DEVELOPMENT QUALITY REQUIREMENTS

Không được:

- Chỉ tạo giao diện prototype.
- Chỉ tạo CRUD cơ bản.
- Hardcode dữ liệu chính.
- Tạo API giả.
- Tạo button không hoạt động.
- Bỏ qua validation.
- Bỏ qua authorization.
- Bỏ qua database relationships.
- Bỏ qua nghiệp vụ tài chính.
- Bỏ qua xử lý lỗi.
- Bỏ qua security.
- Bỏ qua transaction consistency.
- Để toàn bộ logic trong Controller.
- Tạo code trùng lặp không cần thiết.
- Đưa secret vào source code.
- Sử dụng Docker.

Phải:

- Viết code rõ ràng.
- Tách module.
- Tách Business Logic.
- Có error handling.
- Có validation.
- Có test.
- Có logging.
- Có documentation.
- Có database migration.
- Có seed data.
- Có hướng dẫn chạy thực tế.

Nếu một tính năng quá phức tạp, triển khai phiên bản có nghiệp vụ hoạt động thực tế, có kiến trúc mở rộng, không tạo tính năng giả.

---

# 30. FINAL ACCEPTANCE CRITERIA

Hệ thống chỉ được xem là hoàn thành khi đáp ứng:

## User

- Đăng ký và đăng nhập được.
- Quản lý được nhiều tài khoản.
- Tạo và quản lý giao dịch.
- Số dư tự động cập nhật chính xác.
- Tạo và theo dõi ngân sách.
- Nhận cảnh báo khi vượt ngân sách.
- Phát hiện giao dịch bất thường.
- Tạo nhóm và mời thành viên.
- Chia hóa đơn.
- Theo dõi công nợ.
- Thanh toán và xác nhận công nợ.
- Tạo giao dịch định kỳ.
- Quản lý mục tiêu tiết kiệm.
- Xem dashboard và báo cáo.

## Admin

- Quản lý người dùng.
- Theo dõi cảnh báo.
- Xử lý cảnh báo.
- Quản lý danh mục hệ thống.
- Quản lý cấu hình.
- Theo dõi background jobs.
- Xem audit logs.

## Technical

- Frontend kết nối Backend thực tế.
- Database hoạt động ổn định.
- Redis và BullMQ hoạt động.
- Scheduler thực thi đúng.
- Notification hoạt động.
- API có Swagger.
- Có Unit Tests.
- Có Integration Tests.
- Không có lỗi nghiêm trọng về dữ liệu tài chính.
- Chạy được trên Windows mà không cần Docker.

**MỤC TIÊU CUỐI CÙNG:**

Xây dựng Smart Expense thành một sản phẩm Fullstack hoàn chỉnh, có thể demo và sử dụng thực tế, có nghiệp vụ tài chính rõ ràng, xử lý tự động, cảnh báo thông minh, phân quyền chặt chẽ và giao diện chuyên nghiệp.

Ưu tiên theo thứ tự:

1. Business Logic chính xác.
2. Data Consistency.
3. Security.
4. Database Design.
5. Backend Architecture.
6. Frontend UI/UX.
7. Background Processing.
8. Testing.
9. Performance.
10. Maintainability.

Không được đánh đổi tính chính xác của nghiệp vụ tài chính để lấy tốc độ triển khai.