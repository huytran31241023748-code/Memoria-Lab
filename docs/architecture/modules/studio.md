# studio — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.7.2; 4.3.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** photobooth, designs, uploads, assets, memories. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/studio/state.js](../../../js/studio/state.js) | Vanh | trạng thái thiết kế và đối tượng đang chọn | `not_implemented` |
| [js/studio/canvas.js](../../../js/studio/canvas.js) | Vanh | vùng làm việc, tọa độ và khổ sản phẩm | `not_implemented` |
| [js/studio/images.js](../../../js/studio/images.js) | Vanh | thêm, cắt, di chuyển và xoay ảnh | `not_implemented` |
| [js/studio/text.js](../../../js/studio/text.js) | Vanh | chữ tiếng Việt, font, màu và định dạng | `not_implemented` |
| [js/studio/stickers.js](../../../js/studio/stickers.js) | Vanh | chọn và đặt sticker | `not_implemented` |
| [js/studio/background.js](../../../js/studio/background.js) | Vanh | đổi nền theo tài nguyên | `not_implemented` |
| [js/studio/layers.js](../../../js/studio/layers.js) | Vanh | thứ tự lớp, khóa và chọn đối tượng | `not_implemented` |
| [js/studio/history.js](../../../js/studio/history.js) | Vanh | hoàn tác và làm lại | `not_implemented` |
| [js/studio/preview.js](../../../js/studio/preview.js) | Vanh | xem trước riêng với PNG in | `not_implemented` |
| [js/studio/persistence.js](../../../js/studio/persistence.js) | Vanh | lưu/mở cấu hình qua API designs | `not_implemented` |
| [js/studio/export.js](../../../js/studio/export.js) | Vanh | xuất đúng phiên bản và quy cách đã duyệt | `not_implemented` |
| [js/studio/qr.js](../../../js/studio/qr.js) | Vanh | đặt QR đúng sản phẩm/vùng thiết kế | `not_implemented` |
| [js/studio/combo.js](../../../js/studio/combo.js) | Vanh | hai thiết kế riêng trong một combo | `not_implemented` |
| [js/studio/index.js](../../../js/studio/index.js) | Vanh | Điểm nối các phần studio | `adapter_not_mounted` |
| [js/pages/studio.js](../../../js/pages/studio.js) | Vanh | Điểm vào trang studio | `adapter_not_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

HTML/CSS Vanh phụ trách tại [bảng đường dẫn giao diện](../../website-refinement.md). Giữ các điểm vào JS hiện có; file chưa có được tạo khi triển khai chức năng tương ứng, không tạo bản rỗng hoặc đánh dấu Đạt.
