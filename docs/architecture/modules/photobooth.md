# photobooth — Tìm đúng file để làm và sửa lỗi

**Trạng thái cập nhật GĐ3:** các module camera, khung, bộ lọc, đếm ngược, chụp, xem lại và chuyển dữ liệu đã có triển khai frontend; trang `photobooth.html` đã nối `js/pages/photobooth.js`. Luồng chuyển sang Studio hiện ghi payload vào sessionStorage theo khóa `memoria.photobooth.payload`; phía Studio cần đọc khóa này để hoàn tất tích hợp liên module.

**Báo cáo liên quan:** 3.7.1; 4.3.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, studio. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/photobooth/camera.js](../../../js/photobooth/camera.js) | Kim Anh | xin quyền, mở/dừng camera và tải ảnh dự phòng | `implemented_refactored` |
| [js/photobooth/frames.js](../../../js/photobooth/frames.js) | Kim Anh | chọn bố cục khung và số ô ảnh | `not_implemented` |
| [js/photobooth/filters.js](../../../js/photobooth/filters.js) | Kim Anh | hiệu ứng trên ảnh kết quả | `not_implemented` |
| [js/photobooth/countdown.js](../../../js/photobooth/countdown.js) | Kim Anh | đếm ngược và trạng thái chụp | `not_implemented` |
| [js/photobooth/capture.js](../../../js/photobooth/capture.js) | Kim Anh | chụp ảnh từ nguồn camera đã cho phép | `not_implemented` |
| [js/photobooth/review.js](../../../js/photobooth/review.js) | Kim Anh | xem lại và chụp lại | `not_implemented` |
| [js/photobooth/transfer.js](../../../js/photobooth/transfer.js) | Kim Anh | thứ tự ảnh, dữ liệu và chuyển sang Studio | `not_implemented` |
| [js/photobooth/index.js](../../../js/photobooth/index.js) | Kim Anh | Điểm nối các phần photobooth | `adapter_mounted` |
| [js/pages/photobooth.js](../../../js/pages/photobooth.js) | Kim Anh | Điểm vào trang photobooth | `adapter_not_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

HTML/CSS Kim Anh phụ trách tại [bảng đường dẫn giao diện](../../website-refinement.md). Giữ các điểm vào JS hiện có; file chưa có được tạo khi triển khai chức năng tương ứng, không tạo bản rỗng hoặc đánh dấu Đạt.
\n\n## Hợp đồng chuyển dữ liệu sang Studio\n\nPhotobooth ghi một JSON payload vào `sessionStorage["memoria.photobooth.payload"]` với các trường `version`, `source`, `frameId`, `filterId`, `photos` (mảng data URL ảnh theo thứ tự chụp) và `createdAt`. Studio cần đọc và xác thực payload trước khi nạp ảnh vào canvas; không xóa payload cho tới khi nạp thành công. Việc đọc payload ở Studio là điểm phối hợp với chủ module Studio, chưa được xem là hoàn tất chỉ từ phía Photobooth.\n