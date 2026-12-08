# account — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.6; 4.3.3. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** auth. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/account/registration.js](../../../js/account/registration.js) | Quang | biểu mẫu đăng ký và lỗi email trùng | `not_implemented` |
| [js/account/login.js](../../../js/account/login.js) | Quang | đăng nhập và tiếp tục công việc đang làm | `not_implemented` |
| [js/account/password-reset.js](../../../js/account/password-reset.js) | Quang | yêu cầu và hoàn tất khôi phục | `not_implemented` |
| [js/account/profile.js](../../../js/account/profile.js) | Quang | hồ sơ và đổi thông tin | `not_implemented` |
| [js/account/addresses.js](../../../js/account/addresses.js) | Quang | danh sách địa chỉ thuộc tài khoản | `not_implemented` |
| [js/account/index.js](../../../js/account/index.js) | Quang | Điểm nối các phần account | `adapter_not_mounted` |
| [js/pages/auth.js](../../../js/pages/auth.js) | Quang | Điểm vào trang auth | `adapter_not_mounted` |
| [js/pages/account.js](../../../js/pages/account.js) | Quang | Điểm vào trang account | `adapter_not_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

HTML/CSS Quang phụ trách tại [bảng đường dẫn giao diện](../../website-refinement.md). Giữ các điểm vào JS hiện có; file chưa có được tạo khi triển khai chức năng tương ứng, không tạo bản rỗng hoặc đánh dấu Đạt.

## Phối hợp với backend auth ở GĐ2

Thiết kế phiên, cookie, hợp đồng auth và biến thể kiểm thử nằm tại [module auth](auth.md#chuẩn-bị-triển-khai-gđ2). Phần giao diện tài khoản dùng hợp đồng đã được xác nhận, đối chiếu biểu mẫu/đích sau đăng nhập và trạng thái phiên; không lưu danh tính tự khai để cấp quyền. Trạng thái các file trong bảng trên chỉ cập nhật sau khi triển khai và kiểm tra thực tế.
