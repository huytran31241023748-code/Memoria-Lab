# cart-ui — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.8; 4.3.6. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** cart. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/cart/identity.js](../../../js/cart/identity.js) | Quyên | Chuẩn hóa dòng giỏ và nhận diện cấu hình của bản nền | `implemented_refactored` |
| [js/cart/persistence.js](../../../js/cart/persistence.js) | Quyên | Đọc, ghi giỏ localStorage và phát sự kiện | `implemented_refactored` |
| [js/cart/commands.js](../../../js/cart/commands.js) | Quyên | Thêm, đổi số lượng, xóa và làm rỗng giỏ | `implemented_refactored` |
| [js/cart/summary.js](../../../js/cart/summary.js) | Quyên | Tổng số lượng và tổng tiền hiển thị của bản nền | `implemented_refactored` |
| [js/cart/header-badge.js](../../../js/cart/header-badge.js) | Quyên | Biểu tượng và số lượng giỏ ở đầu trang | `implemented_refactored` |
| [js/cart/item-view.js](../../../js/cart/item-view.js) | Quyên | HTML hiển thị một dòng giỏ và nội dung cá nhân hóa | `implemented_refactored` |
| [js/cart/page-view.js](../../../js/cart/page-view.js) | Quyên | Danh sách giỏ, trạng thái rỗng và tổng hiển thị | `implemented_refactored` |
| [js/cart/events.js](../../../js/cart/events.js) | Quyên | Sự kiện tăng/giảm, nhập số lượng, xóa dòng và xóa giỏ | `implemented_refactored` |
| [js/cart/feedback.js](../../../js/cart/feedback.js) | Quyên | Thông báo thêm giỏ, live region và khôi phục focus | `implemented_refactored` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
