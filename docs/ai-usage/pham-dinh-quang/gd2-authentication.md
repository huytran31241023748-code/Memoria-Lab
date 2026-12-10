# Khai báo sử dụng AI — GĐ2: Xác thực mốc 18:00

**Thành viên:** Phạm Đình Quang. **Công cụ:** ChatGPT/Codex. **Thời gian:** 08–09/12/2026.

- **Yêu cầu:** đăng ký/login/logout, băm mật khẩu, phiên máy chủ, Customer/Admin và dữ liệu/kiểm thử xác thực dùng chung.
- **AI hỗ trợ:** viết validator, scrypt, cookie/phiên SQL, middleware, bộ đếm thử sai, form đăng ký/login và header theo phiên; chuẩn bị SQL/seed tài khoản, hướng dẫn và test.
- **Điều chỉnh phạm vi:** tách hồ sơ/địa chỉ/reset/email cùng script/test task 08:30 ra khỏi bản bàn giao 18h, lưu công việc đã làm để tiếp tục sau. Giữ khung có trên main, GET /me và account shell chỉ phục vụ nhận diện phiên/đăng xuất. Không đổi schema baseline hoặc provider mail.
- **Kết quả trước khi tách:** auth SQL riêng có 15/15 ca đạt với hai Customer/một Admin; bản cũ có kết quả header/trình duyệt và test Node được giữ riêng trong lịch sử kiểm thử. Không quy kết những số liệu đó cho bản sau tách.
- **Kiểm chứng sau tách:** npm run check đạt; npm test có 177 ca, 176 đạt/1 bỏ qua symlink Windows; SQL local chạy lại 15/15 đạt và xác minh 19 cột auth/ràng buộc khớp; build đạt. Ca giới hạn phạm vi xác nhận reset chưa triển khai và không công bố trang/route hoàn tất reset.
- **Giới hạn:** chưa nghiệm thu Azure/Render/Vercel; cần kiểm thử lại đúng bản tích hợp. Không chạy DDL/seed hoặc gửi email trên DB chung trong lượt tách. Thành viên phụ trách đọc, hiểu và chịu trách nhiệm trước khi xác nhận bàn giao.
- **Chi tiết:** [kế hoạch](../../kiem-thu/ke-hoach-va-mau-kiem-thu.md), [sổ kết quả](../../kiem-thu/ket-qua.csv), [sổ lỗi](../../kiem-thu/loi-va-kiem-tra-lai.csv), [bàn giao auth](../../../backend/database/migrations/auth-handoff.md).

## 10/12/2026 — Điều chỉnh thời gian chờ form auth

- **ChatGPT/Codex hỗ trợ:** theo yêu cầu tăng thời gian chờ đăng nhập/đăng ký từ 15 lên 120 giây trong `js/account/request.js`. Kiểm tra cú pháp bằng `node --check` và kiểm tra khoảng trắng bằng `git diff --check` đạt; chưa kiểm thử bản thay đổi trên website triển khai. Điều chỉnh giới hạn chờ không xác nhận đã xử lý nguyên nhân backend chậm.

- **Quy tắc đăng nhập cập nhật:** ChatGPT/Codex bỏ kiểm tra bộ đếm chặn 15 phút theo tài khoản. Sai thông tin tiếp tục trả 401, tài khoản bị quản trị viên khóa vẫn bị từ chối và cơ chế xoay phiên giữ giao dịch. Thử đăng nhập đúng ngay sau sáu lần sai, bao gồm khi SQL thử còn bản ghi chặn của phiên bản trước. Chưa áp dụng bản code lên môi trường chung.
