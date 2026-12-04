# Smart Expense

Hệ thống quản lý chi tiêu cá nhân và nhóm bằng **Angular 21 + Angular Material + NestJS 11 + TypeORM + MySQL 8 + Redis/BullMQ**. Chạy trực tiếp trên Windows 10/11. Múi giờ nghiệp vụ `Asia/Ho_Chi_Minh`, giao diện tiếng Việt, tiền tệ VND.

- [Thiết kế yêu cầu gốc](SMART_EXPENSE_DESIGN.md)
- [Kiến trúc, ERD và quy tắc dữ liệu](docs/ARCHITECTURE.md)
- [MySQL schema đầy đủ](docs/schema.sql)
- [Hướng dẫn sử dụng](docs/USER_GUIDE.md)
- [API và quy ước](docs/API.md)
- [Kiểm thử và phạm vi bàn giao](docs/VERIFICATION.md)

## 1. Chuẩn bị trên Windows 10/11

Mở **PowerShell**. Dùng Node.js **22.12+ thuộc nhánh 22 hoặc 24 LTS**, npm đi kèm. Angular 21 dùng TypeScript 5.9. Cài Node 24 từ [nodejs.org](https://nodejs.org/en/download), hoặc dùng Windows Package Manager:

```powershell
winget install --id OpenJS.NodeJS.LTS --exact
winget install --id Git.Git --exact
node --version
npm --version
git --version
```

Nếu gói LTS tại thời điểm cài đã chuyển sang nhánh mới hơn 24, chọn bản Node 24 từ trang chính thức để khớp lockfile. Mở lại PowerShell sau khi cài để cập nhật PATH. Tài liệu tương thích: [Angular versions](https://angular.dev/reference/versions).

### MySQL 8 và Workbench

Tải **MySQL Installer 8.0** từ [MySQL chính thức](https://dev.mysql.com/downloads/installer/). Chọn MySQL Server 8.0 và MySQL Workbench trong trình cài; tạo mật khẩu quản trị, cấu hình cổng `3306`, Windows service `MySQL80`, tự khởi động cùng Windows. Có thể dùng DBeaver để kết nối thay cho Workbench. Hướng dẫn gốc: [MySQL trên Windows](https://dev.mysql.com/doc/refman/8.0/en/windows-installation.html).

Chạy bộ cài đã tải (điều chỉnh đúng đường dẫn/tên file):

```powershell
msiexec /i "$env:USERPROFILE\Downloads\mysql-installer-community-8.0.msi"
```

Kiểm tra và khởi động dịch vụ trong PowerShell **Run as administrator**:

```powershell
Get-Service MySQL80
Start-Service MySQL80
Get-Service MySQL80
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' --version
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqladmin.exe' -u root -p ping
Test-NetConnection 127.0.0.1 -Port 3306
```

`-p` yêu cầu nhập mật khẩu tương tác, không đưa mật khẩu vào command line. Nếu service có tên khác, tìm bằng `Get-Service *mysql*` và thay tên tương ứng.

### Tạo database Smart Expense

Trong Workbench: kết nối `127.0.0.1:3306`, mở SQL tab và chạy:

```sql
CREATE DATABASE IF NOT EXISTS smart_expense
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Tạo user local riêng bằng Workbench → Administration → Users and Privileges: tên `smart_expense_app`, host `127.0.0.1`, đặt mật khẩu do bạn chọn và cấp quyền trên schema `smart_expense` (SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP cho việc chạy/revert migration). Không phải cấp quyền toàn bộ server.

Có thể tạo qua SQL bằng mật khẩu riêng thay chỗ đánh dấu:

```sql
CREATE USER 'smart_expense_app'@'127.0.0.1' IDENTIFIED BY '<mat-khau-do-ban-tu-dat>';
GRANT ALL PRIVILEGES ON smart_expense.* TO 'smart_expense_app'@'127.0.0.1';
```

Backend chỉ dùng MySQL, `synchronize=false`. Không chạy `schema.sql` rồi tiếp tục chạy initial migration trên cùng database: hãy dùng **một cách duy nhất**, ưu tiên migration. `schema.sql` dùng để đọc/đối chiếu hoặc import vào schema trống riêng.

### Redis native bằng Memurai

[Redis hướng dẫn sử dụng Memurai trên Windows](https://redis.io/docs/latest/operate/oss_and_stack/install/install-redis/install-redis-on-windows/). Tải bản Developer từ [Memurai chính thức](https://www.memurai.com/get-memurai). Đây là phần mềm native Windows. Developer Edition phục vụ phát triển/kiểm thử, tự dừng sau 10 ngày và không dùng cho production; xem [điều kiện hiện hành](https://www.memurai.com/get-memurai).

Cách A — cài dịch vụ, PowerShell administrator, thay đúng tên file tải về:

```powershell
msiexec /i "$env:USERPROFILE\Downloads\Memurai.msi" INSTALL_SERVICE=1 PORT=6379 ADD_FIREWALL_RULE=0
Get-Service Memurai
Start-Service Memurai
& 'C:\Program Files\Memurai\memurai.exe' --version
& 'C:\Program Files\Memurai\memurai-cli.exe' -h 127.0.0.1 -p 6379 PING
Test-NetConnection 127.0.0.1 -Port 6379
```

Nếu bộ cài chọn thư mục khác, dùng đường dẫn trong trình cài. Trong `memurai.conf` giữ `bind 127.0.0.1`, `protected-mode yes`, `maxmemory-policy noeviction`, `appendonly yes`. Khởi động lại service sau khi sửa config. Chi tiết lệnh MSI: [tài liệu Memurai](https://docs.memurai.com/en/installation.html).

Cách B — chạy riêng trong thư mục dự án, không cài Windows service:

```powershell
cd D:\cuoiky-thuhien
.\scripts\start-native-redis.ps1 -Port 6379
```

Script tải bộ cài từ API công khai của Memurai, kiểm tra chữ ký Janea Systems, giải nén vào `.local`, bind loopback, bật AOF và ghi log/PID. Nếu chính sách PowerShell chặn script, chạy trực tiếp các lệnh trong file hoặc dùng cách A theo chính sách máy. Nếu cổng đã bị chiếm, chọn `-Port 6380` rồi đặt `REDIS_PORT=6380` trong `.env`.

```powershell
& '.\.local\memurai\Memurai\memurai.exe' --version
& '.\.local\memurai\Memurai\memurai-cli.exe' -h 127.0.0.1 -p 6380 PING
& '.\.local\memurai\Memurai\memurai-cli.exe' -h 127.0.0.1 -p 6380 INFO server
Get-Content '.\.local\redis-6380.log' -Tail 20
.\scripts\stop-native-redis.ps1 -Port 6380
```

`PING` phải trả `PONG`; `INFO server` của bản native có `os:Windows` và đường dẫn `memurai.exe`. Trong phiên bàn giao trên máy này, `.env` dùng **6380** để tách khỏi cổng 6379 đang bị chiếm. Cấu hình mẫu dùng 6379 cho máy mới. Không có thành phần cần Docker, Docker Desktop, Docker Compose hoặc container.

## 2. Cấu hình backend

Từ gốc dự án:

```powershell
Copy-Item backend\.env.example backend\.env
notepad backend\.env
```

Điền `DATABASE_USERNAME`, `DATABASE_PASSWORD`, kiểm tra database `smart_expense`. Tạo hai secret ngẫu nhiên **khác nhau**, tối thiểu 32 ký tự, bằng lệnh sau hai lần và dán vào `JWT_SECRET`, `JWT_REFRESH_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Đặt `SEED_PASSWORD` (12–72 byte UTF-8) để tạo mật khẩu demo. `.env` được git bỏ qua. Không dùng mật khẩu demo cho production. Có thể dùng script tương tác thay cho sao chép file, nếu `.env` chưa tồn tại:

```powershell
.\scripts\new-local-env.ps1 -DatabaseUser smart_expense_app -RedisPort 6379
```

| Biến | Ý nghĩa |
| --- | --- |
| `PORT`, `NODE_ENV` | API mặc định 3000, development/test/production |
| `DATABASE_HOST`, `DATABASE_PORT` | MySQL local 127.0.0.1:3306 |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_NAME` | Credentials riêng, database smart_expense |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Hai khóa khác nhau; access token 15 phút, refresh 7 ngày |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis/Memurai local; mật khẩu tùy cấu hình dịch vụ |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Email; 465 dùng TLS trực tiếp, 587 dùng STARTTLS nếu server hỗ trợ |
| `FRONTEND_URL` | http://localhost:4200, CORS và liên kết email/lời mời |
| `SEED_PASSWORD` | Chỉ dùng seed demo local |

SMTP có thể để trống để dùng thông báo in-app/SSE. Khi chưa có SMTP, chức năng khôi phục/xác minh email trả `SMTP_CONFIGURATION_ERROR` rõ ràng. Sau khi cấu hình SMTP thật và restart backend, worker gửi email qua BullMQ. Thông tin SMTP không xuất qua API quản trị.

Kết nối MySQL trên loopback cho phép lấy khóa RSA để tương thích `caching_sha2_password`; kết nối MySQL từ xa cần cấu hình TLS với chứng chỉ tin cậy trong data-source thay vì cơ chế local này.

## 3. Chạy migration, seed và backend

Sau khi MySQL và Redis chạy:

```powershell
cd D:\cuoiky-thuhien\backend
npm install
npm run migration:run
npm run seed
npm run start:dev
```

Seed là transaction, không ghi đè dữ liệu đã seed. Chạy lại sẽ báo đã tồn tại. Seed tạo 1 admin, 5 user, 3 nhóm, 18 danh mục, nhiều tài khoản, giao dịch 6 tháng, ngân sách/cảnh báo, công nợ/thanh toán, mục tiêu và lịch định kỳ.

Tài khoản demo: `user1@smart-expense.local` đến `user5@smart-expense.local`, quản trị `admin@smart-expense.local`. Mật khẩu của tất cả tài khoản demo là **giá trị `SEED_PASSWORD` lúc chạy seed**. Đổi biến này sau seed không tự đổi mật khẩu tài khoản đã tạo. Không có mật khẩu mẫu hardcode trong source.

Kiểm tra:

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
Start-Process http://localhost:3000/api/docs
```

Swagger: **http://localhost:3000/api/docs**. OpenAPI JSON: **http://localhost:3000/api/docs-json**. API prefix `/api/v1`.

Redis không sẵn sàng làm backend dừng ngay với `REDIS_CONFIGURATION_ERROR` và địa chỉ cần kiểm tra. Thiếu `.env` hoặc JWT secret yếu sẽ có `ENV_CONFIGURATION_ERROR`. Backend không tự tạo schema hoặc tự seed khi khởi động.

## 4. Chạy frontend trong terminal khác

```powershell
cd D:\cuoiky-thuhien\frontend
npm install
npm start
```

Mở **http://localhost:4200**. Angular proxy chuyển `/api` sang `http://127.0.0.1:3000`, không cần hardcode credentials hoặc API token trong frontend. Nếu đổi backend PORT, sửa `frontend/proxy.conf.json` tương ứng.

Cách chạy Angular CLI trực tiếp:

```powershell
npx ng serve
# Hoặc cài CLI cùng major nếu muốn dùng ng serve không có npx:
npm install --global @angular/cli@21
ng version
ng serve
```

Frontend có thể khởi động khi backend đang tắt; thao tác API sẽ có error state để người dùng khởi động backend rồi thử lại.

## 5. Scripts và kiểm thử

Backend, chạy trong `backend/`:

```powershell
npm run start:dev
npm run build
npm run start:prod
npm run migration:run
npm run migration:revert
npm run seed
npm test
npm run test:e2e
```

Frontend, chạy trong `frontend/`:

```powershell
npm install
npm start
npm run build
npm test
```

Kiểm thử trình duyệt dùng Chrome cài trực tiếp trên Windows (hoặc `PLAYWRIGHT_CHANNEL=msedge` để dùng Edge). Khởi động backend/frontend và seed trước, rồi chạy `npm run test:e2e` trong frontend. Bộ test đăng nhập tài khoản demo qua UI, kiểm tra màn hình desktop/mobile/admin và tạo rồi xóa một tài khoản trống phục vụ kiểm thử; không xóa giao dịch demo. Screenshot nằm trong `docs/screenshots/`. Có thể đặt `SEED_PASSWORD` trong môi trường phiên test nếu `.env` không nằm ở đường dẫn mặc định.

`migration:revert` hoàn tác migration gần nhất; initial migration khi revert sẽ xóa bảng dữ liệu. Chỉ dùng trên database bạn chủ động muốn hoàn tác, sao lưu dữ liệu cần giữ trước đó. MySQL DDL có implicit commit; không dựa vào rollback transaction để phục hồi DDL thất bại.

Unit tests backend chạy không cần database. Integration tests dùng MySQL và Redis thật, tạo một database ngẫu nhiên `smart_expense_test_<pid>_<timestamp>` và queue prefix riêng, chạy toàn bộ migrations rồi xóa đúng database vừa tạo khi kết thúc. Tài khoản chạy tests cần quyền CREATE/DROP database test; dùng tài khoản quản trị local cho tests hoặc cấp quyền riêng qua `.env.test`. Không reset database `smart_expense`. Backend sẽ ưu tiên `.env.test` khi script e2e nạp nó; nếu không có thì dùng `.env`.

```powershell
# Kiểm tra nhanh dịch vụ; thay port phù hợp .env
cd D:\cuoiky-thuhien
.\scripts\check-local.ps1 -RedisPort 6380
```

## 6. Vận hành độc lập và xử lý lỗi

| Hiện tượng | Cách xử lý |
| --- | --- |
| MySQL access denied | Kiểm tra user/password/host grant, MySQL80 đang chạy, DATABASE_NAME đúng |
| Table does not exist | Chạy migration trước seed và backend |
| Redis connection refused | Start-Service Memurai hoặc start-native-redis.ps1; kiểm tra port/password/PING |
| EADDRINUSE | Chọn cổng khác trong .env hoặc ng serve --port; cập nhật proxy/FRONTEND_URL tương ứng |
| SMTP_CONFIGURATION_ERROR | Điền đủ SMTP; in-app vẫn sử dụng được khi SMTP chưa cấu hình |
| Job failed | Admin → Background jobs → kiểm tra dịch vụ và chọn Thử lại |
| Không sửa/xóa được giao dịch | Kiểm tra refund/recurring liên quan; hệ thống bảo toàn lịch sử đã liên kết |
| Không xóa được tài khoản | Tài khoản đã có lịch sử; chọn Ẩn hoặc Đóng khi chỉnh sửa |
| ng/npm không nhận | Mở lại terminal và kiểm tra PATH/Node; dùng npm.cmd nếu PowerShell chặn npm.ps1 |
| Browser không nối được API | Kiểm tra proxy.conf.json, PORT backend và /api/v1/health |

Dừng frontend/backend bằng Ctrl+C ở terminal tương ứng. MySQL/Memurai cài dạng service có thể dừng bằng `Stop-Service MySQL80` / `Stop-Service Memurai` trong PowerShell administrator. Chỉ dừng dịch vụ nếu không có ứng dụng khác đang dùng.

Mã nguồn được chia thành `backend/src/modules/`, entities/migrations trong `backend/src/database/`, frontend feature lazy loading trong `frontend/src/app/features/`, API/auth/guards trong `frontend/src/app/core/`, form/dialog/icon dùng lại trong `frontend/src/app/shared/`.
