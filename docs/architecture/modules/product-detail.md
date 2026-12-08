# product-detail — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.5; 4.3.2. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, cart-ui. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/product-detail/status.js](../../../js/product-detail/status.js) | Kim Anh | Thông báo mã sản phẩm thiếu hoặc sai | `implemented_refactored` |
| [js/product-detail/content.js](../../../js/product-detail/content.js) | Kim Anh | Tên, mô tả và bảng thông số sản phẩm | `implemented_refactored` |
| [js/product-detail/options.js](../../../js/product-detail/options.js) | Kim Anh | Lựa chọn thay đổi và thông số cố định | `implemented_refactored` |
| [js/product-detail/photo-slot.js](../../../js/product-detail/photo-slot.js) | Kim Anh | Chọn, gỡ, xem ảnh và giải phóng object URL của một ô | `implemented_refactored` |
| [js/product-detail/photo-upload.js](../../../js/product-detail/photo-upload.js) | Kim Anh | Tạo nhóm ô ảnh theo cấu hình từng sản phẩm | `implemented_refactored` |
| [js/product-detail/lightbox.js](../../../js/product-detail/lightbox.js) | Kim Anh | Ảnh toàn màn hình, phím mũi tên, Escape và trả focus | `implemented_refactored` |
| [js/product-detail/gallery.js](../../../js/product-detail/gallery.js) | Kim Anh | Ảnh chính, ảnh nhỏ và lỗi tải ảnh | `implemented_refactored` |
| [js/product-detail/related-products.js](../../../js/product-detail/related-products.js) | Kim Anh | Danh sách sản phẩm liên quan | `implemented_refactored` |
| [js/product-detail/purchase-controls.js](../../../js/product-detail/purchase-controls.js) | Quyên | Số lượng, ghi chú và thao tác thêm giỏ | `implemented_refactored` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
