# Vanh — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Dữ liệu thiết kế

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Cường, Huy**

Bảng thiết kế/phiên bản: sản phẩm, mẫu, khổ, ảnh nguồn, vị trí/cắt/xoay, chữ/font/màu, sticker/nền/lớp/vùng khóa/QR, preview và file xuất. Phân biệt cấu hình chỉnh sửa, ảnh xem trước và PNG in.

**Kết quả cần điền:**

#### 1.1. Phân biệt cấu hình chỉnh sửa, ảnh xem trước và file xuất in PNG
* **Cấu hình có thể mở lại chỉnh sửa (`canvas_config_json`):** Lưu toàn bộ trạng thái thiết kế dưới dạng JSON (mã sản phẩm, mẫu, khổ, danh sách ảnh nguồn, tọa độ/cắt/xoay, chữ/font/màu, sticker, nền, thứ tự lớp, vùng khóa và khung QR). Khi khách mở lại thiết kế để sửa hoặc nhân bản sang phiên bản mới (khi Admin yêu cầu chỉnh sửa), hệ thống đọc lại JSON này để dựng lại các lớp trên Studio mà không làm mất bản gốc.
* **Ảnh xem trước (`preview_url`):** Ảnh raster (`.png` hoặc `.webp`) độ phân giải trung bình, được xuất tự động mỗi khi khách bấm lưu thiết kế để hiển thị nhanh trong giỏ hàng, chi tiết đơn hàng và danh sách duyệt của Admin.
* **File xuất in chất lượng cao (`print_file_url`):** File `.png` độ phân giải gốc 1:1 theo khổ vật lý (đã loại bỏ các đường viền hướng dẫn/khung khóa giao diện), dùng làm file sản xuất chính thức cho Admin tải về in ấn sau khi thiết kế được duyệt.

#### 1.2. Bảng đặc tả Bảng `designs` (Thông tin định danh thiết kế)

| Tên trường | Ý nghĩa chi tiết của trường | Kiểu | Bắt buộc | Quy tắc kiểm tra dữ liệu | Ví dụ minh họa |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `design_id` | Khóa chính định danh thiết kế | `INT` | Có | Tự tăng, duy nhất | `101` |
| `user_id` | Chủ sở hữu thiết kế (khách đã đăng nhập) | `INT` | Không | Khóa ngoại `users.user_id`; `NULL` nếu chưa đăng nhập | `12` |
| `guest_token` | Mã phiên tạm của khách vãng lai | `VARCHAR(64)` | Không | Bắt buộc nếu `user_id` là `NULL`; gộp vào `user_id` khi đăng nhập | `"gst_8a9b7c"` |
| `product_id` | Mã sản phẩm áp dụng (từ 1 đến 8) | `INT` | Có | Số nguyên `1..8`, khớp bảng `products` | `7` |
| `template_id` | Mã mẫu khung thiết kế được chọn | `VARCHAR(50)` | Có | Khớp mã mẫu hợp lệ thuộc `product_id` tương ứng | `"tpl_qr_01"` |
| `physical_size` | Quy cách khổ vật lý của sản phẩm | `VARCHAR(30)` | Có | Theo quy cách sản phẩm (`5x15cm`, `13x18cm`, `A5`...) | `"13x18cm"` |
| `current_version_no` | Số hiệu phiên bản mới nhất | `INT` | Có | Nguyên dương `>= 1`, tăng `+1` khi gửi bản sửa mới | `1` |
| `status` | Trạng thái xử lý hiện tại của thiết kế | `VARCHAR(30)` | Có | `draft`, `ready_for_cart`, `pending_review`, `needs_revision`, `approved` | `"draft"` |
| `qr_enabled` | Cờ kích hoạt trang kỷ niệm QR | `BIT` | Có | Chỉ bật `1` khi `product_id = 7`; sản phẩm khác ép `0` | `1` |
| `created_at` | Thời điểm tạo thiết kế | `DATETIME` | Có | Tự động ghi nhận theo giờ hệ thống | `"2026-12-02 15:00"` |
| `updated_at` | Thời điểm cập nhật gần nhất | `DATETIME` | Có | Lớn hơn hoặc bằng `created_at` | `"2026-12-02 15:20"` |

#### 1.3. Bảng đặc tả Bảng `design_versions` (Lưu từng phiên bản và dữ liệu chi tiết)

| Tên trường | Ý nghĩa chi tiết của trường | Kiểu | Bắt buộc | Quy tắc kiểm tra dữ liệu | Ví dụ minh họa |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `version_id` | Khóa chính định danh phiên bản | `INT` | Có | Tự tăng, duy nhất | `501` |
| `design_id` | Khóa ngoại liên kết thiết kế gốc | `INT` | Có | Trỏ tới `designs.design_id`; không ghi đè bản đã đặt đơn | `101` |
| `version_no` | Số thứ tự phiên bản (`1, 2, 3...`) | `INT` | Có | Nguyên dương `>= 1`, duy nhất theo `(design_id, version_no)` | `1` |
| `source_images_json` | Danh sách ảnh gốc khách chụp/tải lên | `NVARCHAR(MAX)` | Có | Mảng JSON gồm `slot_index`, `file_path`, `filter`; đủ số ô | `[{"slot":1,"url":"/src/1.jpg"}]` |
| `canvas_config_json` | Cấu hình các lớp thiết kế để mở lại sửa | `NVARCHAR(MAX)` | Có | Chuỗi JSON hợp lệ theo cấu trúc mục 1.4 | `{"width":1560,"layers":[...]}` |
| `preview_url` | Đường dẫn ảnh xem trước trên web | `VARCHAR(255)` | Có | Định dạng `.png` hoặc `.webp` | `"/previews/d101_v1.png"` |
| `print_file_url` | Đường dẫn file PNG độ phân giải gốc để in | `VARCHAR(255)` | Không | Bắt buộc có trước khi chuyển sang `ready_for_cart` | `"/prints/d101_v1.png"` |
| `admin_feedback` | Lý do yêu cầu chỉnh sửa từ Admin | `NVARCHAR(500)` | Không | Bắt buộc nhập khi Admin chuyển sang `needs_revision` | `"Lệch vùng an toàn phải"` |
| `created_at` | Thời điểm lưu phiên bản | `DATETIME` | Có | Tự động ghi nhận khi lưu | `"2026-12-02 15:20"` |

#### 1.4. Cấu trúc thuộc tính bên trong `canvas_config_json`
Toàn bộ đối tượng trên vùng làm việc được lưu theo hệ tọa độ chuẩn của sản phẩm để đảm bảo mở lại sửa hoặc xuất PNG đều khớp vị trí:
* **Nền (`background`):** Lưu loại nền (`color` hoặc `image`) và giá trị mã màu hex hoặc đường dẫn nền (`{"type":"color","value":"#F7EEE8"}`).
* **Lớp ảnh (`image`):** Lưu mã ô (`slot_index`), đường dẫn ảnh nguồn (`src`), tọa độ và kích thước (`x`, `y`, `width`, `height`), vùng cắt (`crop: {x, y, width, height}`), góc xoay (`rotation`), bộ lọc màu (`filter`), thứ tự lớp (`z_index`) và trạng thái khóa (`locked`).
* **Lớp chữ (`text`):** Lưu nội dung (`text`), tọa độ (`x`, `y`), cỡ chữ (`font_size`), phông chữ (`font_family`), mã màu (`color`), căn lề (`align`), góc xoay (`rotation`), thứ tự lớp (`z_index`) và trạng thái khóa (`locked`).
* **Lớp sticker (`sticker`):** Lưu mã tài nguyên sticker (`asset_id`), tọa độ (`x`, `y`), kích thước (`width`, `height`), góc xoay (`rotation`), thứ tự lớp (`z_index`) và trạng thái khóa (`locked`).
* **Vùng khóa & Khung QR (`locked_zone` / `qr_zone`):** Đánh dấu `locked: true` cho viền an toàn (tránh bị khung che) và ô chứa mã QR của sản phẩm 7 (`x`, `y`, `width`, `height`, `z_index` luôn nằm trên cùng). Người dùng không thể xóa, thu nhỏ dưới ngưỡng quét hoặc kéo lớp khác đè lên vùng này.

#### 1.5. Phần còn thiếu và người xử lý
* **Liên kết dữ liệu QR chính thức (Người xử lý: Huy):** Chờ Huy chốt thời điểm sinh URL trang kỷ niệm và mã QR (gắn ảnh mã QR thật vào `qr_zone` ngay khi tạo đơn hay sau khi thanh toán thành công) để đồng bộ bước xuất `print_file_url` cho sản phẩm 7.
* **Kiểu dữ liệu thực tế trên SQL Server (Người xử lý: Yến):** Yến đối chiếu bảng 1.2 và 1.3 để khởi tạo bảng trong `create-tables.sql` ngày 03/12.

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
