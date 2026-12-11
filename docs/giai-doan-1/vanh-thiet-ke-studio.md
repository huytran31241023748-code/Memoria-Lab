# Vanh — Đầu vào giai đoạn 1

**Trạng thái: đã đồng bộ thông số duyệt thiết kế và quy cách xuất in với Cường; sẵn sàng đối chiếu triển khai.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Dữ liệu thiết kế

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Cường, Huy**

Bảng thiết kế/phiên bản: sản phẩm, mẫu, khổ, ảnh nguồn, vị trí/cắt/xoay, chữ/font/màu, sticker/nền/lớp/vùng khóa/QR, preview và file xuất. Phân biệt cấu hình chỉnh sửa, ảnh xem trước và PNG in.

**Kết quả cần điền:**

#### 1.1. Bảng đặc tả thiết kế và phiên bản

| Thành phần | Tên trường | Ý nghĩa chi tiết của trường | Kiểu | Bắt buộc | Quy tắc kiểm tra dữ liệu | Ví dụ minh họa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Định danh** | `design_id` | Khóa chính định danh thiết kế | `INT` | Có | Tự tăng, duy nhất | `101` |
| **2. Phiên bản** | `version_id` | Khóa chính định danh từng phiên bản | `INT` | Có | Tự tăng, duy nhất; không ghi đè bản đã đặt đơn | `501` |
| **2b. Nhóm Combo** | `combo_group_id` | Mã liên kết 2 thiết kế thành phần độc lập thuộc cùng một gói Combo (SP8) | `INT` | Không | Bắt buộc có khi `product_id = 8` (2 bản ghi thiết kế dùng chung 1 mã); sản phẩm đơn để `NULL` | `301` |
| **3. Phiên bản** | `version_no` | Số thứ tự phiên bản (`1, 2, 3...`) | `INT` | Có | Nguyên dương `>= 1`, duy nhất theo `(design_id, version_no)` | `1` |
| **4. Sản phẩm** | `product_id` | Mã sản phẩm áp dụng (1–8) | `INT` | Có | Số nguyên `1..8`, khớp bảng `products` | `7` |
| **5. Mẫu** | `template_id` | ID nội bộ của mẫu được chọn | `INT` | Có | Ánh xạ từ `template_code` (ví dụ `TPL-QR-01`); active và thuộc `product_id` qua `template_products` | `12` |
| **6. Khổ** | `physical_size` | Quy cách khổ vật lý của sản phẩm | `VARCHAR(20)` | Có | Khớp quy cách sản phẩm (`5x15`, `10x15`, `A5`) | `"5x15"` |
| **7. Ảnh nguồn** | `source_images` | Danh sách ảnh gốc khách chụp/tải lên | `JSON` | Có | Mảng `{slot_index, file_id, filter}`; `file_id` là INT hoặc `null` khi nháp; đủ số ô theo sản phẩm | `[{"slot_index":1,`<br>`"file_id":12,"filter":"warm"}]` |
| **8. Vị trí / Cắt / Xoay** | `image_transforms` | Tọa độ, kích thước, vùng cắt và góc xoay từng ảnh | `JSON` | Có | Mảng `{slot_index,x,y,width,height,crop,rotation,z_index}`; `crop` có `x,y,width,height`; `width,height > 0`; `rotation` `-360..360` | `{"slot_index":1,"x":100,"y":120,`<br>`"width":1360,"height":1580,`<br>`"crop":{"x":0,"y":20,"width":800,"height":600},`<br>`"rotation":0,"z_index":1}` |
| **9. Chữ / Font / Màu** | `text_layers` | Nội dung chữ, phông chữ, cỡ chữ, màu sắc và vị trí | `JSON` | Không | `content` UTF-8 (**trần chung tối đa `300` ký tự** cho mỗi lớp chữ tự do; **giới hạn riêng tối đa `60` ký tự** cho vùng lời nhắn/chú thích dưới ảnh); `font_family` hỗ trợ tiếng Việt; `color` mã Hex | `[{"content":"Kỷ niệm ĐL",`<br>`"zone":"caption",`<br>`"font_family":"Playfair Display",`<br>`"font_size":44,"color":"#392F32",`<br>`"x":100,"y":1820,"rotation":0}]` |
| **10. Sticker** | `sticker_layers` | Mã sticker, vị trí, kích thước và góc xoay | `JSON` | Không | `asset_id` là INT khớp danh mục; có `x,y,width,height,rotation,z_index`; `width,height >= 20px`; `rotation` `-360..360` | `[{"asset_id":3,"x":450,"y":1580,`<br>`"width":80,"height":80,`<br>`"rotation":-10,"z_index":5}]` |
| **11. Nền** | `background` | Loại nền (màu đơn hoặc ảnh nền) và giá trị nền | `JSON` | Có | `type` thuộc `color|image`; `value` là mã Hex hoặc đường dẫn hợp lệ | `{"type":"color",`<br>`"value":"#F7EEE8"}` |
| **12. Lớp (Layer)** | `z_index` | Thứ tự xếp chồng của từng đối tượng | `INT` | Có | Số nguyên `>= 0`; nền ở lớp `0`, ảnh/chữ/sticker `>= 1`, vùng khóa/QR ở lớp cao nhất | `3` |
| **13. Vùng khóa** | `locked_zones` | Danh sách vùng an toàn hoặc đối tượng bị khóa sửa/xóa | `JSON` | Có | Mảng `{id,x,y,width,height,locked}`; cờ `locked` là boolean | `[{"id":"safe_margin",`<br>`"x":36,"y":36,"width":600,`<br>`"height":800,"locked":true}]` |
| **14. QR (chỉ SP 7)** | `qr_zone` | Cờ bật vùng QR và tọa độ khung QR trên thiết kế | `JSON` | Có (SP7) | Object `{enabled,x,y,width,height,locked}`; `enabled` chỉ dùng cho SP7; khi bật phải khóa vùng. Không nhúng `share_url` vào cấu hình; dịch vụ QR liên kết sau | `{"enabled":true,"x":148,`<br>`"y":1430,"width":296,`<br>`"height":296,"locked":true}` |
| **15. Preview** | `preview_file_id` | ID file xem trước trong kho Files | `INT` | Không | FK tới `files.file_id`; `NULL` khi lưu nháp/chưa tích hợp Files | `12` |
| **16. File xuất** | `print_file_id` | ID PNG độ phân giải gốc dùng để in trong kho Files | `INT` | Không | FK tới `files.file_id`; `NULL` khi lưu nháp, phải có trước luồng sản xuất; PNG theo quy cách in đã duyệt | `13` |

#### 1.2. Phân biệt cấu hình chỉnh sửa, ảnh xem trước và PNG in

| Tiêu chí | Cấu hình chỉnh sửa (`canvas_config_json`) | Ảnh xem trước (`preview_file_id`) | PNG in (`print_file_id`) |
| :--- | :--- | :--- | :--- |
| **Bản chất dữ liệu** | Dữ liệu có cấu trúc JSON lưu toàn bộ thông số từ mục 4 đến 14 trong bảng trên. | `INT` tham chiếu bản ghi file preview trong `files`. | `INT` tham chiếu bản ghi PNG in trong `files`; PNG độ phân giải gốc 1:1 theo khổ vật lý ở `300 ppi` (`≤ 20 MiB`). |
| **Khả năng chỉnh sửa** | Mở lại được trên Studio để tiếp tục sửa hoặc nhân bản sang `version_no` mới mà không làm hỏng bản cũ. | Không mở lại để chỉnh sửa từng lớp được. | Không dùng để chỉnh sửa lại trên Studio. |
| **Thành phần hiển thị** | Lưu riêng từng lớp đối tượng, tọa độ và thuộc tính khóa. | File lưu qua module Files; không lưu URL trực tiếp trong `design_versions`. | File lưu qua module Files; gộp phẳng toàn bộ lớp nội dung, **loại bỏ** đường viền hướng dẫn/khung lưới giao diện; QR thật được liên kết ở luồng đơn SP7. |
| **Mục đích sử dụng** | Lưu trữ trạng thái thiết kế trong CSDL (`design_versions`) phục vụ hoàn tác, sửa lỗi và tạo phiên bản mới. | Hiển thị hình thu nhỏ trong giỏ hàng, chi tiết đơn hàng, lịch sử phiên bản và danh sách duyệt của Admin. | File sản xuất chính thức để Admin tải về in ấn sau khi thiết kế được duyệt. |

#### 1.3. Vòng đời trạng thái thiết kế & quy tắc chuyển trạng thái (đồng bộ với Cường & Quyên)

| Giai đoạn / Mã trạng thái | Phạm vi áp dụng | Điều kiện kích hoạt | Quyền thao tác của khách trên Studio | Ràng buộc dữ liệu & Admin |
| :--- | :--- | :--- | :--- | :--- |
| **Nháp / Trong giỏ / Chờ thanh toán VNPay**<br>*(Chưa vào luồng duyệt)* | Bản nháp đã lưu của khách, thiết kế nằm trong giỏ hàng, hoặc dòng đơn thuộc đơn VNPay đang ở trạng thái `awaiting_payment`. | Khách lưu bản nháp, thêm vào giỏ hoặc mới tạo đơn VNPay chưa xác thực `paid`. | Được mở lại chỉnh sửa tự do (tạo `version_no` mới nếu đã gắn giỏ/đơn). | **Ẩn khỏi hàng đợi duyệt** của Admin; không cho duyệt thiết kế khi đơn VNPay chưa `paid`. |
| **`pending_review`**<br>*(Chờ duyệt)* | Dòng đơn đã vào hàng đợi kiểm duyệt của Admin. | Đơn COD hợp lệ được tạo, hoặc đơn VNPay nhận kết quả `paid`, hoặc khách gửi lại bản sửa sau yêu cầu chỉnh sửa. | **Khóa chỉnh sửa** trên Studio (chỉ xem trạng thái chờ duyệt). | Admin thực hiện **Duyệt (`approved`)** hoặc **Yêu cầu sửa (`needs_revision`)**. |
| **`needs_revision`**<br>*(Yêu cầu chỉnh sửa)* | Dòng đơn / thành phần thiết kế bị Admin từ chối duyệt. | Admin bấm **Yêu cầu sửa** và nhập lý do phản hồi. | **Mở khóa chỉnh sửa**; Studio hiển thị cảnh báo kèm nội dung `admin_feedback` mới nhất để khách sửa và gửi bản `version_no` mới. | Bắt buộc lưu `admin_feedback` khác rỗng, `reviewed_by`, `reviewed_at`. |
| **`approved`**<br>*(Đã duyệt – Đủ điều kiện sản xuất)* | Dòng đơn / thành phần thiết kế đạt yêu cầu in ấn. | Admin kiểm tra và bấm **Duyệt**. | **Khóa vĩnh viễn** chỉnh sửa trên Studio. | Cho phép Admin tải file được tham chiếu bởi `print_file_id` của đúng `version_id` đã duyệt sau khi Files xác nhận quyền, rồi chuyển đơn sang `in_production`. |

#### 1.4. Phần còn thiếu và người xử lý
- **Kiểu dữ liệu SQL Server đã bàn giao cho persistence:** `design_id`, `version_id`, `version_no`, `product_id`, `user_id` và `combo_group_id` dùng `INT`; JSON Konva lưu `NVARCHAR(MAX)`. Schema cụ thể và phụ thuộc Products được ghi tại [migration guide](../../backend/database/migrations/README.md).
- **Phiên bản thiết kế theo dòng đơn (Vanh và Quyên):** Studio gửi `design_id` và `version_id` đúng cặp. Theo [đặc tả giỏ/đơn của Quyên](quyen-gio-hang-don-hang.md), dòng đơn giữ cặp này tại lúc đặt. Sửa thiết kế tạo phiên bản mới. Dòng đơn chỉ cập nhật phiên bản qua luồng khách gửi lại bản sửa sau yêu cầu của Admin (`needs_revision` → `pending_review`) và có ghi lịch sử. Với SP8, `combo_group_id` liên kết hai thiết kế; nếu Admin chỉ đánh `needs_revision` 1 trong 2 thiết kế, **thành phần còn lại giữ nguyên trạng thái `approved` và khóa chỉnh sửa**. Bản ghi phiên bản chỉ giữ `preview_file_id`/`print_file_id`; URL tải file do module Files cấp sau khi kiểm tra quyền.
- **Liên kết QR và file in (Huy và Vanh):** SP7 dùng `memory_id` của đúng thiết kế và dòng đơn theo [đặc tả QR của Huy](huy-qr-trien-khai.md). Điều kiện và thời điểm kích hoạt trang theo Q06 trong tệp Huy. QR dùng để in phải trỏ tới trang kỷ niệm (`share_url`) của đúng dòng đơn. File in lấy từ phiên bản đã được duyệt. Quy trình vẫn áp dụng cho đơn COD đủ điều kiện.

## 2. Camera và dữ liệu chuyển vào Studio

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Kim Anh, Quyên**

Ghi danh sách ảnh/thứ tự/hiệu ứng cần giữ/sản phẩm-mẫu. Ghi cách nhận ảnh khi từ chối hoặc không có camera. Chọn cách giữ file để không mất khi chuyển trang; object URL đơn thuần không phải lưu trữ bền.

**Kết quả cần điền:**

#### 2.1. Bảng đặc tả danh sách ảnh, thứ tự, hiệu ứng cần giữ và sản phẩm – mẫu

| Thành phần | Tên trường | Ý nghĩa chi tiết của trường | Kiểu | Bắt buộc | Quy tắc kiểm tra dữ liệu | Ví dụ minh họa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Sản phẩm** | `product_id` | Mã sản phẩm khách đã chọn từ trang sản phẩm/camera | `INT` | Có | Số nguyên `1..8`, khớp danh mục sản phẩm | `7` |
| **Mẫu** | `template_id` | ID nội bộ của mẫu khung thiết kế đi kèm sản phẩm | `INT` | Có | Request nhận `template_id` hoặc ánh xạ `template_code` sang ID; mẫu active và thuộc `product_id` | `12` (`TPL-QR-01`) |
| **Danh sách ảnh** | `photos[].file_id` | Mã định danh từng file ảnh sau khi chụp hoặc tải lên | `VARCHAR(64)` | Có | Chuỗi duy nhất cho từng ảnh trong phiên | `"img_01"` |
| **Danh sách ảnh** | `photos[].width`, `height` | Kích thước gốc của ảnh tính bằng pixel | `INT` | Có | Số nguyên dương `> 0` | `width: 1200, height: 1600` |
| **Thứ tự ảnh** | `photos[].slot_index` | Số thứ tự ô khung mà ảnh được gán vào | `INT` | Có | Số nguyên `1..N` (`N` là số ô tối đa của `template_id`), không trùng lặp | `1` |
| **Hiệu ứng cần giữ** | `photos[].filter` | Bộ lọc màu áp dụng riêng cho từng ảnh lúc chụp/chọn | `VARCHAR(30)` | Không | Thuộc danh sách mã hiệu ứng (`none`, `bw`, `vintage`, `warm`, `cool`); mặc định `"none"` | `"warm"` |
| **Hiệu ứng cần giữ** | `global_filter` | Bộ lọc màu chung của cả phiên chụp (nếu áp dụng đồng loạt) | `VARCHAR(30)` | Không | Thuộc danh sách mã hiệu ứng hợp lệ; ghi đè lên ảnh chưa chọn filter riêng | `"none"` |

#### 2.2. Cách nhận ảnh khi người dùng từ chối quyền hoặc thiết bị không có camera
1. **Nhận diện trạng thái camera:** Khi khởi tạo `navigator.mediaDevices.getUserMedia({ video: true })`, nếu trình duyệt trả về lỗi `NotAllowedError` (người dùng từ chối cấp quyền), `NotFoundError` (thiết bị không có webcam/camera) hoặc `NotReadableError` (camera đang bị ứng dụng khác chiếm dụng), hệ thống tự động ẩn khung xem trước trực tiếp và chuyển sang giao diện tải ảnh thủ công.
2. **Nhận file qua bộ chọn tệp (File Input / Kéo thả):** Hiển thị nút chọn ảnh từ thiết bị (`<input type="file" accept="image/jpeg,image/png,image/webp" multiple>`) hỗ trợ chọn nhiều ảnh cùng lúc hoặc kéo thả trực tiếp vào từng ô khung.
3. **Kiểm tra hợp lệ và gán thứ tự:**
   - Chỉ chấp nhận định dạng `.jpg`, `.png`, `.webp` với dung lượng tối đa **10 MB/ảnh (10.000.000 byte)**, kiểm tra trước khi tải và khi xác nhận lưu. Ảnh vượt giới hạn bị từ chối.
   - Tự động gán `slot_index` từ `1` đến `N` theo thứ tự người dùng chọn file (cho phép bấm đổi chỗ 2 ô hoặc chọn lại từng ảnh lẻ trước khi xác nhận).
   - Áp dụng bộ lọc màu (nếu người dùng chọn) và đóng gói dữ liệu theo đúng cấu trúc Bảng 2.1 để Studio xử lý đồng nhất như ảnh chụp từ camera.

#### 2.3. Cách giữ file để không mất khi chuyển trang (thay thế `Object URL`)
- **Lý do không dùng `Object URL` đơn thuần:** Đường dẫn tạo từ `URL.createObjectURL(file)` chỉ trỏ tới vùng nhớ tạm của tab trình duyệt hiện tại. Khi chuyển hướng từ trang chụp sang trang thiết kế (`studio.html`), tải lại trang (`F5`) hoặc mở lại từ giỏ hàng, `Object URL` tự hủy và gây lỗi không tải được ảnh.
- **Lưu ảnh và chuyển cấu hình:** Khi khách đã đăng nhập, dùng API upload hiện có để xin quyền ghi có thời hạn và tải ảnh trực tiếp lên kho riêng theo mục 3.1. Backend xác nhận file và trả `file_id`. Đọc lại ảnh bằng tuyến có kiểm tra quyền theo [hợp đồng API](../api/README.md).
- **Dữ liệu chuyển trang:** Dùng `sessionStorage` để giữ thứ tự ô, bộ lọc, sản phẩm, mẫu và `file_id` của ảnh đã lưu. Trong lúc chưa đăng nhập, ảnh vẫn thuộc phiên thao tác trên trình duyệt. Sau khi đăng nhập mới chuyển ảnh lên kho riêng và nhận `file_id` để lưu thiết kế.

#### 2.4. Phần còn thiếu và người xử lý
- **Danh sách mã `template_id` và số lượng ô ảnh tối đa (`N`) theo từng sản phẩm (Người xử lý: Kim Anh & Cường):** Cần Kim Anh và Cường chốt bảng ánh xạ giữa `product_id` (1–8), `template_id` và số ô ảnh bắt buộc để màn hình Camera/Upload kiểm tra đủ số lượng file trước khi mở nút chuyển sang Studio.
- **Cơ chế giữ phiên tạm của khách vãng lai từ Studio sang Giỏ hàng (Người xử lý: Quyên):** Cần Quyên thống nhất cách truyền khóa `session_id` (và `guest_token`) từ trang Studio sang Giỏ hàng để đảm bảo ảnh và cấu hình đã chọn không bị đứt mạch nếu khách chưa đăng nhập.
- **Điểm nối upload (Vanh và Yến, phối hợp Huy):** Dùng `file_id` từ API upload để gắn ảnh vào thiết kế. Kho riêng lưu file và API kiểm tra quyền khi đọc. Thời hạn dọn ảnh tạm ngoài QR theo quy tắc của module upload.

## 3. Thông số mẫu và xuất in

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Cường, Kim Anh, Yến, Huy**

**Quy cách Giai đoạn 1 dùng để triển khai.** Danh mục và số ô theo [tệp Kim Anh](kim-anh-san-pham.md#1-danh-sách-sản-phẩm). Kiểm tra số ảnh tối thiểu trước khi vào Studio và số ảnh tối đa khi thêm ô hoặc lưu. Camera, tải ảnh và Studio áp dụng cùng giới hạn. SP4 bắt đầu với 1 ô, SP6 bắt đầu với 4 ô. Ở combo, kiểm tra riêng số ảnh cho từng thành phần.

#### 3.1. Quy cách mẫu và xuất PNG (Q08)

| Mã SP | Tên sản phẩm | Khổ cắt | Pixel bản in chiều dọc | Số ô ảnh | Kết quả xuất |
| --- | --- | --- | --- | --- | --- |
| SP1 | Photostrip 1×3 – Hàn Quốc | 5 × 15 cm | 591 × 1772 | 3 ô một cột | Một PNG |
| SP2 | Photostrip 1×4 – Vintage | 5 × 15 cm | 591 × 1772 | 4 ô một cột | Một PNG |
| SP3 | Postcard 2×2 – Y2K | 10 × 15 cm | 1181 × 1772 | 4 ô, bố cục 2×2 | Một PNG |
| SP4 | Khung tranh Desktop Custom | 10 × 15 cm | 1181 × 1772 | 1–4 ô | Một PNG |
| SP5 | Thiệp kỷ niệm cá nhân hóa | A5 (148 × 210 mm) | 1748 × 2480 | 1 ô mặt trước | Một PNG |
| SP6 | Scrapbook để bàn | A5 (148 × 210 mm) | 1748 × 2480 | 4–8 ô | Một PNG |
| SP7 | Dải ảnh + QR Digital Keepsake | 5 × 15 cm | 591 × 1772 | 3 ô ảnh và vùng QR riêng | Một PNG có QR |
| SP8 | Set quà combo Photostrip + Frame | 5 × 15 cm và 10 × 15 cm | 591 × 1772 và 1181 × 1772 | 3 ô cho dải và 1 ô cho ảnh khung (cả hai không QR) | Hai PNG riêng |

- Xuất PNG sRGB ở **300 ppi** theo khổ cắt trong bảng. Mẫu ngang đảo chiều rộng và chiều cao theo cùng khổ. Giữ chữ, chi tiết quan trọng và toàn bộ QR cách mép cắt **ít nhất 3 mm** (36 px ở 300 ppi). Màu nền có thể phủ tới mép cắt. Kích thước trong bảng là kích thước file thành phẩm. Yêu cầu bleed riêng của xưởng được đối chiếu khi thử in.
- **Tối đa 20 MiB (20.971.520 byte) mỗi PNG bản in.** Ảnh đầu vào JPG/PNG/WebP tối đa **10 MB (10.000.000 byte)/ảnh**. Độ dài nội dung chữ áp dụng **trần chung 300 ký tự** cho lớp chữ tự do trên Canvas và **giới hạn riêng 60 ký tự** cho vùng lời nhắn/chú thích dưới ảnh. Tệp gửi trực tiếp lên kho riêng qua quyền ghi có thời hạn do backend cấp. Backend xác nhận kích thước, định dạng và quyền trước khi ghi tham chiếu. API Vercel xử lý quyền và metadata, vì [giới hạn mặc định của Vercel Functions](https://vercel.com/docs/functions/limitations) là 4,5 MB cho body request hoặc response.
- SP7 giữ vùng QR khóa trong mẫu. Cạnh vùng QR **tối thiểu 25 mm khi in** (dành ít nhất **296 × 296 px** ở 300 ppi), bao gồm vùng trắng trống **ít nhất 4 mô-đun mỗi cạnh**. Dùng mô-đun vuông đen trên nền trắng, kích thước mô-đun nguyên pixel khi kết xuất. Tăng vùng nếu cần để đạt cả kích thước tối thiểu và lưới nguyên pixel. Giữ toàn bộ vùng này trong lề an toàn 3 mm. [Hướng dẫn vùng trống QR của DENSO WAVE](https://www.denso-wave.com/fsys/en/adcd/download/category/catalog/autoid_products/2022_05.pdf#page=45).
- PNG phải lấy từ phiên bản đã duyệt, đúng khổ, đủ ảnh/chữ/lớp và đúng `share_url` của dòng đơn SP7 (tuyệt đối không để chữ giữ chỗ `QR ZONE` trên file xuất). Kiểm tra kích thước pixel, font, chất lượng ảnh và lề trước khi in. In thử đúng khổ ở tỷ lệ 100% rồi quét đúng URL **3/3 lần trên Android và 3/3 lần trên iOS**. Ghi mẫu, kích thước đo thực tế, thiết bị và kết quả. Chỉ ghi đạt sau lần thử thực tế.

Số liệu và kết quả ở mục 4 ghi theo lần chạy prototype cũ. Các kích thước tham khảo trước đây như `130 px`, `110 × 110 px` hoặc `2.2 × 2.2 cm` không dùng cho bản in SP7.

#### 3.2. Đặc tả cấu trúc lưu trữ và truy vết cho sản phẩm Combo (SP 8)
Đối với sản phẩm Combo gồm 2 thành phần thiết kế độc lập trong cùng một mục chọn (dải 3 ô `5 × 15 cm` và ảnh khung 1 ô `10 × 15 cm`, cả hai không có QR):
- **Hai cấu hình thiết kế riêng biệt:** Hệ thống khởi tạo **2 bản ghi thiết kế tách rời** (`design_id_1` và `design_id_2`, mỗi bản ghi có `product_id`, `template_id`, `version_id` và `canvas_config_json` riêng) được gom nhóm chung dưới một mã liên kết `combo_group_id` (để Quyên hiển thị gộp 1 dòng trong giỏ hàng/đơn hàng nhưng vẫn mở sửa riêng từng món trên Studio). Khi chuyển đổi qua lại giữa hai thành phần trên Studio, trạng thái chỉnh sửa chưa lưu của từng thành phần được giữ độc lập, không bị ghi đè hay làm mất dữ liệu.
- **Duyệt và sửa độc lập từng thành phần:** Admin duyệt riêng từng thành phần (`design_id_1`, `design_id_2`). Nếu Admin chỉ đánh `needs_revision` 1 trong 2 thiết kế, **thành phần còn lại giữ nguyên trạng thái `approved` và khóa chỉnh sửa**; khách chỉ mở sửa lại đúng thành phần bị từ chối. Đơn chỉ chuyển sang `approved` khi cả 2 thành phần đều đạt.
- **Hai file xuất in và truy vết độc lập:** Khi xuất bản in và duyệt đơn, hệ thống sinh **2 file PNG riêng biệt** (hai `print_file_id`, mỗi bản ghi thuộc đúng `version_id`). Admin (Cường) khi tải file sản xuất của đơn Combo sẽ nhận đủ 2 file gắn kèm nhãn định danh theo mã đơn hàng và thứ tự thành phần (`order_{order_id}_combo_item1_v{no}.png` và `order_{order_id}_combo_item2_v{no}.png`) để tránh in nhầm hoặc thiếu bản in.

#### 3.3. Kiểm tra khi tích hợp

- Kim Anh và Vanh dùng cùng số ô trong bảng 3.1 cho cấu hình sản phẩm và template. Mã template thực tế được đối chiếu khi nhập dữ liệu.
- Vanh kiểm tra kết xuất, Huy kiểm tra URL QR theo dòng đơn và Cường kiểm tra bản in thử. Ghi kết quả theo ca nghiệm thu ở mục 3.1.

## 4. Ví dụ và kết quả thử kỹ thuật

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Yến, Quyên, Cường, Huy**

Dữ liệu mẫu Photostrip, QR, combo. Đặt mã thử tại prototypes/studio/ kèm cách chạy; chứng minh lưu-mở lại-xuất PNG, chữ tiếng Việt và hướng lịch sử undo/redo. Ghi kết quả thật, lỗi và phần chưa thử.

**Kết quả cần điền:**

**4. Ví dụ và kết quả thử kỹ thuật**
Loại: GitHub · DL: 03/12 · Bàn giao: Yến, Quyên, Cường, Huy
Link PR/commit: https://github.com/huytran31241023748-code/Memoria-Lab/pull/12

#### 4.1. Vị trí mã nguồn & cách chạy bản thử nghiệm
- **Thư mục chứa mã thử:** `prototypes/studio/` (nhánh `feature/product-customization`, PR `#12`), gồm 2 tệp `index.html` và `studio-prototype.js` (giới hạn phạm vi PR trong `prototypes/studio/`, giữ nguyên `README.md` và `QUY_UOC_CHUNG.md` theo nhánh `main`).
- **Cách chạy:** Kéo nhánh `feature/product-customization` (hoặc tải về từ PR `#12`) và mở trực tiếp tệp `prototypes/studio/index.html` bằng trình duyệt Chrome/Cốc Cốc/Edge (chạy thuần HTML5 Canvas và JavaScript, không cần cài đặt máy chủ hay thư viện ngoài).

#### 4.2. Bảng dữ liệu mẫu & kết quả kiểm thử thực tế *(Ghi nhận lần chạy prototype đầu tiên trước khi chốt Bảng 3.1)*

| Hạng mục thử nghiệm | Dữ liệu / Thao tác kiểm thử (bản thử cũ) | Kết quả thực tế ghi nhận | Trạng thái |
| :--- | :--- | :--- | :--- |
| **1. Dữ liệu mẫu 3 nhóm SP** | Nạp 3 cấu hình JSON mẫu ở lần chạy prototype đầu tiên: mẫu dải ảnh 4 ô (`5×15cm`, `400×1200px`), mẫu khung bật `qr_zone` (`13×18cm`, `600×840px`), và mẫu Combo 2 thiết kế độc lập. *(Lưu ý: thông số chính thức của SP1, SP7 và SP8 áp dụng theo Bảng 3.1).* | Khung Canvas đổi kích thước đúng tỉ lệ từng mẫu; riêng mẫu bật `qr_zone` hiển thị và khóa cố định vùng QR, 2 mẫu còn lại tự động ẩn QR. | Đạt *(bản thử cũ — cần cập nhật theo Bảng 3.1)* |
| **2. Lưu & Mở lại cấu hình** | Bấm **Lưu cấu hình (JSON)** để ghi `canvas_config_json` vào `localStorage`, chuyển sang mẫu khác rồi bấm **Mở lại từ cấu hình đã lưu**. | Khôi phục chính xác toàn bộ tọa độ khung ảnh, nội dung chữ, phông chữ, màu sắc và trạng thái `qr_zone` của bản đã lưu. | Đạt |
| **3. Xuất file PNG in** | Bấm **Xuất file PNG in (ẩn khung lưới)** trên mẫu đang hiển thị viền nét đứt căn lề. | Trình duyệt xuất thành công tệp PNG sạch hoàn toàn viền nét đứt (`showGrid = false`), giữ nguyên ảnh và chữ. | Đạt *(cần bổ sung QR thật thay chữ `QR ZONE`)* |
| **4. Hiển thị chữ tiếng Việt** | Nhập chuỗi chứa đầy đủ dấu thanh và nguyên âm tiếng Việt (`Kỷ niệm Đà Lạt - Tiếng Việt ă â ê ô ơ ư đ`) trên 2 phông chữ `Be Vietnam Pro` và `Playfair Display`. | Chữ hiển thị sắc nét cả trên giao diện Canvas lẫn trong tệp PNG xuất ra, không lỗi dấu hay rớt về font hệ thống. | Đạt |
| **5. Lịch sử Undo / Redo** | Thực hiện liên tiếp nhiều thao tác đổi nội dung/phông chữ, sau đó bấm **Hoàn tác (Undo)** và **Làm lại (Redo)**. | Con trỏ lịch sử lùi/tiến chính xác từng trạng thái trên Canvas; tự động xóa nhánh tương lai khi phát sinh thao tác mới sau khi Undo; tự khóa nút khi chạm đầu/cuối lịch sử. | Đạt *(cần chỉnh giới hạn về 20 bước & đồng bộ ô nhập chữ)* |

#### 4.3. Lỗi ghi nhận, phần chưa thử & người xử lý tiếp theo (đã đối chiếu với Lead)
- **Lỗi đã xử lý trong quá trình thử:** Ở lần xuất PNG đầu tiên, khung viền nét đứt (`setLineDash`) hỗ trợ căn lề bị dính vào ảnh in xuất ra; đã khắc phục bằng cờ `renderCanvas(false)` trước khi gọi `canvas.toDataURL('image/png')`.
- **Các điểm lệch giữa PR `#12` hiện tại và quy định chốt trong đặc tả (cần đồng bộ lại mã nguồn):**
  1. **Cấu hình SP1, SP7, SP8:** Đổi SP1 về 3 ô (`TPL-PS-01`, `591 × 1772 px`, `5 × 15 cm`); đổi SP7 về 3 ô (`TPL-QR-01`, `591 × 1772 px`, `5 × 15 cm`); cấu hình SP8 gồm dải 3 ô (`5 × 15 cm`) và ảnh khung 1 ô (`10 × 15 cm`), cả hai không có QR.
  2. **Mã QR thật trên SP7:** Thay khung vẽ chữ `QR ZONE` (`110 × 110 px`) bằng mã QR thật trỏ tới `share_url` của dòng đơn với vùng in tối thiểu `25 × 25 mm` (`≥ 296 × 296 px` ở 300 ppi, tính cả vùng trắng `4 mô-đun` mỗi cạnh).
  3. **Combo SP8 & schema dữ liệu:** Giữ trạng thái chưa lưu khi chuyển qua lại giữa 2 tab thành phần combo, gắn chung `combo_group_id`, xuất đủ 2 file PNG riêng và chuyển cấu trúc JSON sang đúng Bảng 1.1 (`source_images` có `file_id`, `image_transforms`, `text_layers`, `sticker_layers`...).
  4. **Chuẩn file in & Undo/Redo:** Đổi lề an toàn thành `36 px` (`3 mm` ở 300 ppi), xuất PNG đúng kích thước Bảng 3.1 và kiểm tra dung lượng `≤ 20 MiB`; chỉnh bộ đệm Undo/Redo về đúng `20 bước` và cập nhật đồng bộ giá trị ô nhập chữ `<input>` khi hoàn tác/làm lại.
  5. **Phạm vi PR `#12`:** Khôi phục `README.md` và `QUY_UOC_CHUNG.md` về đúng phiên bản của nhánh `main` để xử lý xung đột merge, chỉ giữ thay đổi trong thư mục `prototypes/studio/`.
- **Phần chưa thử trong phạm vi prototype (chuyển sang Giai đoạn 2):**
  - Chưa kiểm thử tải ảnh thật dung lượng tối đa 10 MB/ảnh từ camera/thiết bị và thao tác kéo-thả, phóng to/thu nhỏ, xoay trực tiếp trên Canvas (`js/studio/canvas.js`, `js/studio/upload.js`).
  - Chưa kiểm thử in thử thực tế ở tỷ lệ 100% và quét đúng URL `3/3` lần trên Android và `3/3` lần trên iOS.
  - Chưa kiểm thử lưu trữ vào cơ sở dữ liệu máy chủ (mới xác minh lưu cục bộ qua `localStorage`).
- **Người xử lý:**
  - **Vanh:** Hoàn thiện thiết kế Figma Trang 03 – Sáng tạo (Giai đoạn 1), đồng bộ PR `#12` theo các mục đã liệt kê ở trên và lập trình đầy đủ các mô-đun thao tác Canvas, chữ, sticker, nền, lịch sử ở Giai đoạn 2 (`js/studio/*`).
  - **Cường & Quyên:** Tiếp nhận cấu trúc `canvas_config_json` và bảng vòng đời trạng thái (mục 1.3) để xây dựng bảng lưu thiết kế/phiên bản và luồng duyệt trên Admin/Đơn hàng.

## 5. Figma sáng tạo

**Loại: Cả hai** · **DL: 03/12** · **Bàn giao: Yến, Kim Anh, Quyên, Huy**

Figma trang 03 – Sáng tạo: Photobooth/chọn mẫu/Studio/preview/memory. Ghi link frame, nút/điểm đến và lỗi camera/file/lưu/đăng nhập. Lấy component chung của Yến, không tự chọn phong cách khác.

**Kết quả cần điền:**

**5. Figma sáng tạo**
Loại: Cả hai · DL: 03/12 · Bàn giao: Yến, Kim Anh, Quyên, Huy

#### 5.1. Liên kết file & quy chuẩn giao diện áp dụng
- **Link file Figma chung của nhóm:** https://www.figma.com/design/xrh9faEsLQYTbNbpP9TnQC/01---03.-Quy-chu%E1%BA%A9n-thi%E1%BA%BFt-k%E1%BA%BF--lu%E1%BB%93ng-t%C3%A0i-kho%E1%BA%A3n-v%C3%A0-qu%E1%BA%A3n-tr%E1%BB%8B?node-id=0-1&t=0pairZZI9YjZlQs3-1
- **Vị trí trang thiết kế:** Page `Trang 03 – Sáng tạo (Vanh)`.
- **Đồng bộ quy chuẩn & thư viện chung:** Toàn bộ màn hình sử dụng đúng bảng màu, kiểu chữ và bo góc từ `css/style.css` và bộ thành phần chung của Yến (nền `#F7EEE8`, thẻ `#FFFFFF`, viền `#EAD7D5`, chữ chính `#392F32`, màu nhấn `#A84868`, nền nhấn phụ `#FBE9EE`, thông báo lỗi `#9C303A`; font tiêu đề `Playfair Display`, font giao diện `Poppins`; bo góc thẻ `16px`, ảnh `12px`, nút bấm dạng viên thuốc `999px`).

#### 5.2. Bảng chi tiết các màn hình, nút chuyển bước và trạng thái lỗi

| Màn hình / Frame | Thành phần công cụ & nội dung chính | Nút bấm & Điểm đến (Điều hướng) | Trạng thái lỗi & xử lý |
| :--- | :--- | :--- | :--- |
| **01. Photobooth (Chụp / Tải ảnh)** | Khung xem trước Camera trực tiếp (`16:9`), bộ đếm ngược (`3s`), nút lật gương, tab chuyển đổi **Chụp Photobooth** / **Tải ảnh từ máy**, dải hiển thị các ô ảnh đã chụp kèm nút chụp lại/xóa từng tấm. | • **Chụp ảnh ngay:** Chụp và đưa ảnh vào ô trống kế tiếp.<br>• **← Quay lại:** Về Trang 02 (Chi tiết sản phẩm) hoặc Trang chủ.<br>• **Tiếp tục chọn mẫu →:** Chuyển sang Frame `02. Chọn mẫu khung` (chỉ mở khóa khi đủ số ảnh tối thiểu). | • **Lỗi Camera:** Cảnh báo khi trình duyệt chặn quyền truy cập hoặc không tìm thấy camera, kèm nút chuyển nhanh sang **Tải ảnh từ máy**.<br>• **Lỗi File:** Cảnh báo khi ảnh sai định dạng (ngoài JPG/PNG/WebP) hoặc vượt quá dung lượng cho phép (**trên 10 MB/ảnh**). |
| **02. Chọn mẫu khung (Template)** | Thanh lọc danh mục (`Tất cả (8)`, `Photostrip`, `Thiệp & Postcard`, `Khung tranh & Scrapbook`, `Combo`), lưới 8 mẫu sản phẩm hiển thị kèm kích thước vật lý (`5×15cm`, `10×15cm`, `A5`...) và đơn giá. | • **Chọn mẫu này:** Đánh dấu khung được chọn (`✓ Đã chọn`).<br>• **← Quay lại bước 1:** Quay về Frame `01. Photobooth` (giữ nguyên ảnh đã chụp).<br>• **Vào Studio thiết kế →:** Chuyển sang Frame `03. Studio thiết kế` với cấu hình khung đã chọn. | • **Chưa chọn mẫu:** Khóa nút tiếp tục và hiển thị nhắc chọn 1 mẫu khung trước khi vào Studio. |
| **03. Studio thiết kế** | Bố cục 2 cột: Cột trái cố định khung Canvas xem trước trực tiếp (riêng SP 7 khóa cố định vùng QR góc dưới phải); cột phải gồm các mục **Mẫu khung**, **Màu nền & Hoa văn**, **Bộ lọc ảnh**, **Sticker & Chữ tiếng Việt** (`Playfair Display` / `Poppins`, giới hạn 300 ký tự chữ tự do / 60 ký tự lời nhắn dưới ảnh), cùng biểu ngữ cảnh báo khi thiết kế ở trạng thái `needs_revision` (hiển thị `admin_feedback`). | • **← Đổi mẫu:** Quay lại Frame `02. Chọn mẫu khung`.<br>• **Hoàn tác / Làm lại:** Lùi/tiến lịch sử chỉnh sửa (tối đa 20 bước, đồng bộ ô nhập chữ).<br>• **Lưu bản nháp:** Lưu cấu hình thiết kế (`v1, v2...`).<br>• **Tải bản xem trước (PNG):** Xuất nhanh ảnh xem thử.<br>• **Xem trước & Đặt in →:** Chuyển sang Frame `04. Preview`. | • **Lỗi Đăng nhập:** Bật hộp thoại *“Đăng nhập để lưu bản nháp”* khi khách chưa đăng nhập mà bấm lưu (có tùy chọn **Đăng nhập ngay** hoặc **Tiếp tục không lưu**).<br>• **Lỗi Lưu thiết kế:** Hiển thị thông báo lỗi kết nối/hết phiên kèm nút **Thử lại**. |
| **04. Preview (Xem trước bản in)** | Hiển thị bản thiết kế hoàn chỉnh đã ẩn toàn bộ khung lưới và tay cầm chỉnh sửa; thẻ tóm tắt thông tin sản phẩm, kích thước, mã phiên bản (`v1`), đơn giá và ô tick xác nhận kiểm tra nội dung trước khi in. | • **← Quay lại chỉnh sửa:** Quay về Frame `03. Studio thiết kế` để sửa tiếp.<br>• **Xác nhận & Thêm vào giỏ hàng:** Chốt phiên bản thiết kế và chuyển sang Trang 04 (Giỏ hàng). | • **Chưa xác nhận kiểm tra:** Khóa nút thêm vào giỏ cho đến khi người dùng tick ô *“Tôi đã kiểm tra kỹ ảnh và chữ trước khi in”*. |
| **05. Trang kỷ niệm (QR Memory – theo quy định Q06)** | Giao diện trang web lưu giữ kỷ niệm số của SP7 (`memory_id`), thể hiện trạng thái kích hoạt theo **Q06** (`draft` chưa chia sẻ công khai, `active` đang mở chia sẻ qua link/QR, `disabled` đã tắt): tiêu đề kỷ niệm, ngày tháng, bộ sưu tập ảnh gốc chất lượng cao có phóng to, hộp lời nhắn gửi kèm, nút bật/tắt chia sẻ của chủ trang và mã xác thực QR. | • **Sao chép liên kết chia sẻ:** Copy URL trang kỷ niệm gửi bạn bè (chỉ hoạt động khi trạng thái là `active`).<br>• **Bật / Tắt chia sẻ công khai:** Chuyển trạng thái giữa `active` và `disabled` (chỉ hiển thị với chủ sở hữu đơn hàng).<br>• **Tự tạo kỷ niệm của bạn →:** Điều hướng về Frame `01. Photobooth` để khách mới bắt đầu trải nghiệm. | • **Trạng thái `draft` / `disabled` hoặc URL không tồn tại:** Hiển thị màn hình thông báo trang kỷ niệm chưa được kích hoạt công khai hoặc đã bị chủ trang/hệ thống tắt chia sẻ (do hủy đơn theo Q06–Q07) và nút quay về Trang chủ. |

#### 5.3. Phần còn thiếu & người xử lý tiếp theo
- **Phần còn thiếu / cần đồng bộ tiếp:**
  - Hiện mới gắn link gốc của file Figma nhóm (`node-id=0-1`); cần gắn thêm **link trỏ trực tiếp tới cụm frame Trang 03 (`Copy link to selection`)** sau khi hoàn tất rà soát bố cục cuối cùng.
  - Cần đối chiếu lại một lượt các component dùng chung (Header, Footer, Modal đăng nhập) sau khi Yến hoàn thiện bản chốt thư viện chung để đảm bảo đồng bộ 100% giữa các trang.
- **Người xử lý:**
  - **Vanh:** Hoàn tất rà soát kết nối Prototype (mũi tên chuyển bước), cập nhật link frame chi tiết của Trang 03 và gửi Yến, Kim Anh, Quyên, Huy nghiệm thu.
  - **Yến & Kim Anh:** Kiểm tra tính nhất quán giữa Trang 03 (Sáng tạo) với Trang 01–02 (Trang chủ, Danh mục & Chi tiết sản phẩm).
  - **Huy & Quyên:** Tiếp nhận các luồng chuyển trang và trạng thái lỗi đăng nhập/lưu thiết kế để khớp nối với Trang 04 (Giỏ hàng) và Trang 05 (Tài khoản).

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 2.6.2 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| **1. Đặc tả kỹ thuật Studio & dữ liệu thiết kế** (`docs/giai-doan-1/vanh-thiet-ke-studio.md`) | [Tệp đặc tả trên nhánh `main`](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/vanh-thiet-ke-studio.md) | Huy, Quyên, Cường, Yến, Kim Anh | 07/12/2026 | Quy cách xuất in đã chốt tại mục 3 và vòng đời duyệt đã đồng bộ với Cường tại mục 1.3. Còn thử bản in thực tế và đối chiếu bảng lưu thiết kế với Cường/Quyên ở Giai đoạn 2. |
| **2. Prototype kỹ thuật Studio** (`prototypes/studio/index.html` & `studio-prototype.js`) | [Commits PR `#12` (`feature/product-customization`)](https://github.com/huytran31241023748-code/Memoria-Lab/pull/12/commits) | Yến, Quyên, Cường, Huy | 03/12/2026 | Đang đồng bộ lại thông số SP1/SP7/SP8, QR thật, Combo `combo_group_id`, lề 3 mm, Undo/Redo 20 bước và gỡ conflict `README.md`/`QUY_UOC_CHUNG.md` theo đối chiếu của Lead. |
| **3. Thiết kế Figma Trang 03 – Sáng tạo** (Photobooth, Chọn mẫu, Studio, Preview, Trang kỷ niệm Q06 & các trạng thái lỗi) | [Figma nhóm – Trang 03 (`Vanh`)](https://www.figma.com/design/xrh9faEsLQYTbNbpP9TnQC/01---03.-Quy-chu%E1%BA%A9n-thi%E1%BA%BFt-k%E1%BA%BF--lu%E1%BB%93ng-t%C3%A0i-kho%E1%BA%A3n-v%C3%A0-qu%E1%BA%A3n-tr%E1%BB%8B?node-id=0-1&t=0pairZZI9YjZlQs3-1) | Yến, Kim Anh, Quyên, Huy | 07/12/2026 | Cần gắn link trỏ trực tiếp tới cụm frame Trang 03 (`Copy link to selection`) và đối chiếu lại thư viện component chung sau khi Yến chốt bản cuối. |

Phần Figma/sitemap: GitHub giữ link và phiên bản; báo cáo viết 2.5.4/3.1 theo đúng người và giai đoạn trong bảng mục lục. Hạn bản thiết kế không tự biến thành hạn hoàn thiện toàn bộ Chương 3.

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
