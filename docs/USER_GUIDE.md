# Hướng dẫn sử dụng Smart Expense

## Đăng nhập và dữ liệu demo

Mở `http://localhost:4200`. Chọn tài khoản `user1@smart-expense.local` đến `user5@smart-expense.local`, hoặc admin `admin@smart-expense.local`. Mật khẩu là `SEED_PASSWORD` đã cấu hình khi chạy seed. Có thể đăng ký tài khoản mới; dữ liệu của tài khoản mới bắt đầu rỗng.

## Theo dõi tiền cá nhân

1. **Tài khoản tiền → Thêm tài khoản**: đặt tên, loại và số dư ban đầu; bật thấu chi nếu tài khoản hỗ trợ số dư âm. Số dư ban đầu chỉ đặt khi tạo để bảo toàn lịch sử.
2. **Giao dịch → Thêm giao dịch**: chọn Thu nhập, Chi tiêu hoặc Chuyển tiền. Nhập số nguyên VNĐ, ngày đã phát sinh, mô tả. Danh mục phải tương ứng loại thu/chi.
3. Chuyển tiền chọn tài khoản nguồn và đích khác nhau. Hai số dư cập nhật cùng commit; báo cáo thu chi bỏ qua chuyển tiền.
4. Nhấn mô tả trong bảng để xem chi tiết hoặc đính kèm hóa đơn PNG/JPEG/WebP tối đa 5MB. Ảnh chỉ truy cập bằng API đã xác thực của chủ sở hữu.
5. Sửa giao dịch sẽ hoàn tác tác động cũ rồi áp dụng tác động mới; xóa sẽ khôi phục số dư. Nếu làm số dư âm không được phép, toàn bộ thay đổi bị từ chối.
6. Chọn **Hoàn tiền** trên khoản chi: liên kết expense gốc, có thể hoàn nhiều phần nhưng tổng không vượt gốc. Giao dịch đã refund hoặc sinh từ recurring được bảo toàn, không sửa/xóa trực tiếp.
7. Tìm kiếm/lọc ngày, loại, tài khoản, danh mục, khoảng tiền; nhấn tiêu đề để sắp xếp; dùng thanh phân trang. CSV/Excel xuất tối đa 10.000 dòng theo filter và quyền của chính người dùng.

Không xóa tài khoản đã có lịch sử tài chính; chọn ẩn hoặc đóng. Tài khoản đóng không được phép phát sinh giao dịch.

## Ngân sách và cảnh báo

**Ngân sách → Thêm ngân sách**: chọn tên, hạn mức, ngày bắt đầu/kết thúc. Bỏ danh mục để theo dõi toàn bộ chi; chọn danh mục để đặt hạn mức riêng. Chu kỳ tuần/tháng/custom được biểu diễn bằng khoảng ngày. Có thể tạo ngân sách nhóm nếu là OWNER/ADMIN.

Các thẻ hiển thị đã chi, còn lại, % sử dụng và dự đoán cuối kỳ. Công thức dự đoán: chi tiêu trung bình theo số ngày đã trôi qua × tổng ngày trong kỳ. Đây là dự đoán, không phải cam kết. Refund giảm chi tiêu; transfer không tính vào ngân sách.

Ngưỡng mặc định 50%, 80%, 100%, 120%; có thể chỉnh cho ngân sách. Worker kiểm tra mỗi phút; mỗi ngưỡng chỉ cảnh báo một lần cho một ngân sách/kỳ. Tạo ngân sách mới cho kỳ mới, thay vì đổi ngày trên ngân sách đã có lịch sử.

**Cảnh báo** hỗ trợ tiếp nhận → điều tra/giải quyết hoặc bỏ qua, kèm ghi chú và lịch sử. Phát hiện bất thường gồm giao dịch lớn, chi tiêu ngày tăng đột biến, nghi trùng trong 5 phút, tăng chi tiêu danh mục và số dư thấp. Hệ thống chỉ gợi ý kiểm tra, không tự xóa giao dịch.

## Chi tiêu nhóm

1. **Chi tiêu nhóm → Tạo nhóm**, chọn có yêu cầu phê duyệt khoản chi thành viên và giới hạn mỗi hóa đơn hay không.
2. Owner/Admin **Mời thành viên** bằng email. Copy liên kết sinh ra và gửi cho người đó. Người nhận đăng nhập đúng email, mở liên kết và chọn tham gia/từ chối. Lời mời hết hạn sau 3 ngày; mời lại sẽ thu hồi lời mời cũ.
3. **Thêm hóa đơn**: chọn người trả, ngày, tổng tiền, cách chia và thành viên được chia. Equal chia đều; Percentage tổng tỷ lệ 100; Exact tổng phần tiền bằng hóa đơn; Shares phân bổ theo trọng số. Phần dư nguyên VND dùng phần dư lớn nhất.
4. Thành viên chỉ được ghi khoản mình đã trả; Owner/Admin có thể ghi thay người trả trong nhóm. Nếu bật duyệt, khoản chi của MEMBER chờ Owner/Admin phê duyệt mới tạo công nợ.
5. Tab **Công nợ & thanh toán** hiển thị ai nợ ai, số gốc, còn lại. Người nợ báo đã thanh toán sau khi chuyển tiền thực tế; số đang chờ xác nhận được giữ chỗ để chống báo quá nợ.
6. Chỉ người nhận tiền được xác nhận hoặc tranh chấp. Xác nhận giảm nợ đúng một lần; tranh chấp không giảm nợ, trả lại phần giữ chỗ. Hai bên đối chiếu rồi tạo yêu cầu mới phù hợp.
7. Owner phân quyền ADMIN/MEMBER, chuyển quyền sở hữu; Admin không thể đổi Owner. Không rời/xóa thành viên khi còn công nợ hoặc hóa đơn chờ duyệt. Đóng nhóm chỉ khi không còn nợ.

Hóa đơn nhóm là sổ chia chi phí, không tự trừ ví cá nhân. Nếu muốn phản ánh khoản thực trả trong ví, ghi giao dịch cá nhân tương ứng. Settlement ghi nhận xác nhận bên ngoài ứng dụng, không kết nối ngân hàng hay tự chuyển tiền.

## Giao dịch định kỳ

Tạo lịch trong **Giao dịch định kỳ**: tài khoản, thu/chi, danh mục, số tiền, ngày bắt đầu, optional ngày kết thúc, chu kỳ ngày/tuần/tháng/năm và khoảng lặp. Mỗi 2 tuần = frequency WEEKLY, interval 2.

Scheduler tìm lịch đến hạn mỗi phút. Worker tạo giao dịch và cập nhật số dư/ngày chạy tiếp cùng transaction. Ngày 31 được ghim về cuối tháng ngắn rồi quay lại ngày 31 ở tháng tiếp theo. Retry không tạo lại kỳ đã thực thi. Có thể tạm dừng/tiếp tục; kỳ thất bại do số dư cần nạp thêm tiền và Admin retry job. Với lịch bắt đầu từ quá khứ, hệ thống bắt kịp từng kỳ, tối đa một kỳ mỗi vòng scheduler.

## Mục tiêu tiết kiệm

Tạo mục tiêu, số tiền, hạn và ưu tiên. **Dành thêm tiền** chuyển tiền từ tài khoản sang phần dành riêng; **Rút tiền** trả lại tài khoản. Hai thao tác không tính thu/chi; dashboard tổng tài sản có thể đối chiếu bằng số dư khả dụng + tiền dành riêng. Không rút quá số đang dành, không hạ target xuống dưới tiền đã dành. Thông báo ở 25/50/75/100% và nhắc nguy cơ trước hạn 7 ngày. Lịch sử đóng góp có thể mở trên thẻ mục tiêu.

## Dashboard và báo cáo

Tổng quan hiển thị số dư khả dụng, thu/chi tháng, tiền dành riêng, tỷ lệ tiết kiệm, biểu đồ 6 tháng, cơ cấu danh mục, giao dịch mới, ngân sách và mục tiêu. Insight tính từ dữ liệu thật; tài khoản mới có empty state. Báo cáo cho phép đổi khoảng ngày/tài khoản và xuất CSV. Khoảng ngày tùy chọn có thể dùng cho tuần, tháng, năm hoặc custom.

## Thông báo và bảo mật

Chuông ở topbar cập nhật số chưa đọc qua SSE đã xác thực. Trung tâm thông báo hỗ trợ tìm kiếm, đọc/chưa đọc, đọc tất cả và xóa. Xóa in-app giữ email outbox đến khi worker xử lý xong.

**Hồ sơ & cài đặt**: sửa tên, avatar, thông báo email, giờ yên lặng 0–23 theo Việt Nam, ngưỡng giao dịch lớn/số dư thấp. Email bảo mật bỏ qua giờ yên lặng. Email nghiệp vụ dùng retry exponential backoff, còn in-app được ghi trong database trước khi gửi.

Chia sẻ cảnh báo với Admin mặc định tắt. Bật là đồng ý cho Admin xem cảnh báo tài chính; tắt sẽ thu hồi quyền xem những cảnh báo đã chia sẻ. Admin không có quyền mở tài khoản/giao dịch riêng tư của bạn.

Đổi mật khẩu thu hồi mọi session. Có thể xem/thu hồi từng phiên hoặc đăng xuất mọi thiết bị. Quên mật khẩu/xác minh email cần SMTP thật; liên kết một lần có hiệu lực 30 phút, token lưu hash. Refresh token được rotation và lưu trong sessionStorage của tab; access token chỉ giữ trong memory. Đóng tab sẽ xóa refresh token phía trình duyệt.

## Quản trị

Đăng nhập tài khoản admin và chọn **Quản trị hệ thống**: tổng quan users/groups/cảnh báo được chia sẻ/jobs, khóa/mở user, xử lý/gán cảnh báo, thêm/sửa/ngừng dùng danh mục mặc định, cấu hình ngưỡng, audit metadata và retry jobs thất bại. Khóa user thu hồi session ngay. Audit view không trả before/after snapshot tài chính riêng tư. SMTP và secret quản lý qua `.env` trên máy backend.

Tab **Mẫu thông báo** cho phép sửa tiêu đề/nội dung của từng loại notification nghiệp vụ. Biến `{{title}}` và `{{message}}` được thay bằng dữ liệu thực; nội dung bắt buộc giữ `{{message}}`. Thay đổi áp dụng cho notification mới. Mẫu email bảo mật được tách riêng để luôn giữ liên kết một lần. Mọi thay đổi template có audit log.
