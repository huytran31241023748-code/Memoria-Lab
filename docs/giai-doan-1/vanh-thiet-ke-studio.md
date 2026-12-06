# Vanh — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Dữ liệu thiết kế

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Cường, Huy**

Bảng thiết kế/phiên bản: sản phẩm, mẫu, khổ, ảnh nguồn, vị trí/cắt/xoay, chữ/font/màu, sticker/nền/lớp/vùng khóa/QR, preview và file xuất. Phân biệt cấu hình chỉnh sửa, ảnh xem trước và PNG in.

**Kết quả cần điền:**

#### 1.1. Bảng đặc tả thiết kế và phiên bản (sản phẩm, mẫu, khổ, ảnh nguồn, vị trí/cắt/xoay, chữ/font/màu, sticker/nền/lớp/vùng khóa/QR, preview và file xuất)

| STT | Thành phần | Tên trường | Ý nghĩa chi tiết của trường | Kiểu dự kiến | Bắt buộc | Quy tắc kiểm tra dữ liệu | Ví dụ minh họa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Định danh thiết kế** | `design_id` | Khóa chính định danh thiết kế | `INT` | Có | Tự tăng, duy nhất | `101` |
| 2 | **Phiên bản** | `version_id` | Khóa chính định danh từng phiên bản | `INT` | Có | Tự tăng, duy nhất; không ghi đè bản đã đặt đơn | `501` |
| 3 | **Phiên bản** | `version_no` | Số thứ tự phiên bản (`1, 2, 3...`) | `INT` | Có | Nguyên dương `>= 1`, duy nhất theo `(design_id, version_no)` | `1` |
| 4 | **Sản phẩm** | `product_id` | Mã sản phẩm áp dụng (1–8) | `INT` | Có | Số nguyên `1..8`, khớp bảng `products` | `7` |
| 5 | **Mẫu** | `template_id` | Mã mẫu khung thiết kế được chọn | `VARCHAR(50)` | Có | Khớp mã mẫu hợp lệ thuộc `product_id` | `"tpl_qr_01"` |
| 6 | **Khổ** | `physical_size` | Quy cách khổ vật lý của sản phẩm | `VARCHAR(30)` | Có | Khớp quy cách sản phẩm (`5x15cm`, `10x15cm`, `13x18cm`, `A5`) | `"13x18cm"` |
| 7 | **Ảnh nguồn** | `source_images` | Danh sách ảnh gốc khách chụp/tải lên | `JSON` | Có | Mảng object `{slot_index, file_path, filter}`; đủ số ô của SP | `[{"slot_index":1,"file_path":"/uploads/src/u12_01.jpg","filter":"warm"}]` |
| 8 | **Vị trí / Cắt / Xoay** | `image_transforms` | Tọa độ, kích thước, vùng cắt và góc xoay từng ảnh | `JSON` | Có | `x, y` trong vùng làm việc; `width, height > 0`; `crop: {x,y,w,h}` nằm trong ảnh gốc; `rotation` `-360..360` | `{"slot_index":1,"x":100,"y":120,"width":1360,"height":1580,"crop":{"x":0,"y":20,"w":800,"h":600},"rotation":0}` |
| 9 | **Chữ / Font / Màu** | `text_layers` | Nội dung chữ, phông chữ, cỡ chữ, màu sắc và vị trí | `JSON` | Không | `content` UTF-8 (`1..300` ký tự); `font_family` thuộc bộ font hỗ trợ tiếng Việt; `color` mã Hex `#XXXXXX` | `[{"id":"txt_1","content":"Kỷ niệm Đà Lạt","font_family":"Playfair Display","font_size":44,"color":"#392F32","x":100,"y":1820,"rotation":0}]` |
| 10 | **Sticker** | `sticker_layers` | Mã sticker, vị trí, kích thước và góc xoay | `JSON` | Không | `asset_id` khớp danh mục sticker; `width, height >= 20px`; `rotation` `-360..360` | `[{"id":"stk_1","asset_id":"stk_heart_01","x":450,"y":1580,"width":80,"height":80,"rotation":-10}]` |
| 11 | **Nền** | `background` | Loại nền (màu đơn hoặc ảnh nền) và giá trị nền | `JSON` | Có | `type` thuộc `color|image`; `value` là mã Hex hoặc đường dẫn tài nguyên hợp lệ | `{"type":"color","value":"#F7EEE8"}` |
| 12 | **Lớp (Layer)** | `z_index` | Thứ tự xếp chồng của từng đối tượng trong cấu hình | `INT` | Có | Số nguyên `>= 0`; nền ở lớp `0`, ảnh/chữ/sticker `>= 1`, vùng khóa/QR ở lớp cao nhất | `3` |
| 13 | **Vùng khóa** | `locked_zones` | Danh sách vùng an toàn hoặc đối tượng bị khóa sửa/xóa | `JSON` | Có | Cờ `locked: true`; chặn thao tác xóa, thu nhỏ dưới ngưỡng hoặc kéo lớp khác đè lên | `[{"id":"safe_margin","x":48,"y":48,"locked":true}]` |
| 14 | **QR (chỉ SP 7)** | `qr_zone` | Cờ kích hoạt và tọa độ khung chứa mã QR | `JSON` | Không | Chỉ bật khi `product_id = 7`; `width, height >= 130px`, `locked: true`; SP khác để `NULL` | `{"enabled":true,"x":1330,"y":1930,"width":150,"height":150,"locked":true}` |
| 15 | **Preview** | `preview_url` | Đường dẫn ảnh xem trước hiển thị trên web | `VARCHAR(255)` | Có | Định dạng `.png` hoặc `.webp` | `"/uploads/previews/d101_v1.png"` |
| 16 | **File xuất** | `print_file_url` | Đường dẫn file PNG độ phân giải gốc dùng để in | `VARCHAR(255)` | Không | Định dạng `.png`, tỉ lệ 1:1 theo `physical_size`; bắt buộc có trước khi thêm giỏ hàng | `"/uploads/prints/d101_v1_print.png"` |

#### 1.2. Phân biệt cấu hình chỉnh sửa, ảnh xem trước và PNG in

| Tiêu chí | Cấu hình chỉnh sửa (`canvas_config_json`) | Ảnh xem trước (`preview_url`) | PNG in (`print_file_url`) |
| :--- | :--- | :--- | :--- |
| **Bản chất dữ liệu** | Dữ liệu có cấu trúc JSON lưu toàn bộ thông số từ mục 4 đến 14 trong bảng trên. | Ảnh bitmap nén (`.png` hoặc `.webp`) độ phân giải trung bình. | Ảnh bitmap không nén (`.png`) độ phân giải gốc 1:1 theo khổ vật lý. |
| **Khả năng chỉnh sửa** | Mở lại được trên Studio để tiếp tục sửa hoặc nhân bản sang `version_no` mới mà không làm hỏng bản cũ. | Không mở lại để chỉnh sửa từng lớp được. | Không dùng để chỉnh sửa lại trên Studio. |
| **Thành phần hiển thị** | Lưu riêng từng lớp đối tượng, tọa độ và thuộc tính khóa. | Gộp phẳng toàn bộ lớp thành 1 ảnh duy nhất để tải nhanh. | Gộp phẳng toàn bộ lớp nội dung, **loại bỏ** đường viền hướng dẫn/khung lưới giao diện và gắn mã QR thật (với SP 7). |
| **Mục đích sử dụng** | Lưu trữ trạng thái thiết kế trong CSDL (`design_versions`) phục vụ hoàn tác, sửa lỗi và tạo phiên bản mới. | Hiển thị hình thu nhỏ trong giỏ hàng, chi tiết đơn hàng, lịch sử phiên bản và danh sách duyệt của Admin. | File sản xuất chính thức để Admin tải về in ấn sau khi thiết kế được duyệt. |
## 2. Camera và dữ liệu chuyển vào Studio

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Kim Anh, Quyên**

Ghi danh sách ảnh/thứ tự/hiệu ứng cần giữ/sản phẩm-mẫu. Ghi cách nhận ảnh khi từ chối hoặc không có camera. Chọn cách giữ file để không mất khi chuyển trang; object URL đơn thuần không phải lưu trữ bền.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. Thông số mẫu và xuất in

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Cường, Kim Anh, Yến, Huy**

Bảng khổ vật lý/kích thước làm việc/số ô/vùng an toàn/PNG. Đánh dấu thông số chưa chốt thay vì tự đặt DPI/dung lượng/giới hạn. Combo có hai cấu hình và hai file xuất cần truy vết.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 4. Ví dụ và kết quả thử kỹ thuật

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Yến, Quyên, Cường, Huy**

Dữ liệu mẫu Photostrip, QR, combo. Đặt mã thử tại prototypes/studio/ kèm cách chạy; chứng minh lưu-mở lại-xuất PNG, chữ tiếng Việt và hướng lịch sử undo/redo. Ghi kết quả thật, lỗi và phần chưa thử.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 5. Figma sáng tạo

**Loại: Cả hai** · **DL: 03/12** · **Bàn giao: Yến, Kim Anh, Quyên, Huy**

Figma trang 03 – Sáng tạo: Photobooth/chọn mẫu/Studio/preview/memory. Ghi link frame, nút/điểm đến và lỗi camera/file/lưu/đăng nhập. Lấy component chung của Yến, không tự chọn phong cách khác.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 2.6.2 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

Phần Figma/sitemap: GitHub giữ link và phiên bản; báo cáo viết 2.5.4/3.1 theo đúng người và giai đoạn trong bảng mục lục. Hạn bản thiết kế không tự biến thành hạn hoàn thiện toàn bộ Chương 3.

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
