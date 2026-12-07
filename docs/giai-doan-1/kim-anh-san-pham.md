# Kim Anh — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Danh sách sản phẩm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vanh, Quyên, Cường**

Giữ ID 1–8. Từng sản phẩm có tên, loại, khổ vật lý, chất liệu, số ảnh, cá nhân hóa, QR, chủ đề, mô tả. Sản phẩm 1 không QR; sản phẩm 7 QR; Scrapbook A5 một mặt có đế; combo hai thiết kế 5×15 và 10×15.

**Kết quả cần điền:**

**Bản đối chiếu tạm do Huy bổ sung, chờ Kim Anh xác nhận.** Giữ nguyên `product_id` 1–8 và mã `category` trong dữ liệu hiện tại. Tên, khổ vật lý và phạm vi QR theo quy cách nhóm đã thống nhất. Với các sản phẩm ghi “hiện có”, số ô lấy từ cấu hình trên website để đối chiếu, giới hạn của template Studio chờ Kim Anh và Vanh xác nhận.

| `product_id` | Tên sản phẩm | `category` | Khổ in và thành phần | Ảnh và bố cục | Chất liệu theo mô tả website | Cá nhân hóa và QR |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Photostrip 1×3 – Hàn Quốc | `photostrip` | 5 × 15 cm | 3 ô, một cột | Giấy ảnh bóng hoặc giấy mỹ thuật nhám | Chọn ảnh, mẫu, chữ và sticker. Bản đầu không có QR. |
| 2 | Photostrip 1×4 – Vintage | `photostrip` | 5 × 15 cm | 4 ô, một cột | Giấy ảnh mờ | Ảnh và lời nhắn theo tông vintage. Bản đầu không có QR. |
| 3 | Postcard 2×2 – Y2K | `cards` | 10 × 15 cm, một mặt | 4 ô, bố cục 2×2 | Giấy ảnh | Tùy chỉnh nền, chữ và sticker. Bản đầu không có QR. |
| 4 | Khung tranh Desktop Custom | `frames` | Ảnh 10 × 15 cm, khung để bàn | 1 ô ban đầu, thêm tối đa đến 4 ô. | Khung gỗ MDF, mặt trong suốt | Cá nhân hóa ảnh hoặc bố cục. Bản đầu không có QR. |
| 5 | Thiệp kỷ niệm cá nhân hóa | `cards` | A5, thiệp phẳng in một mặt | 1 ô ảnh mặt trước. | Giấy bìa mỹ thuật | Ảnh và lời chúc. Bản đầu không có QR. |
| 6 | Scrapbook để bàn | `frames` | A5, in một mặt, kèm đế trưng bày | 4 ô ban đầu, thêm tối đa đến 8 ô. | Giấy mỹ thuật nhám | Chọn mẫu, ảnh, chữ và sticker. Bản đầu không có QR. |
| 7 | Dải ảnh + QR Digital Keepsake | `photostrip` | Dải ảnh 5 × 15 cm, có vùng QR | 3 ô ảnh. Vùng QR tách riêng khỏi các ô ảnh. | Giấy ảnh bóng | QR dẫn tới trang kỷ niệm chứa nội dung được phép chia sẻ theo đặc tả của Huy. |
| 8 | Set quà combo Photostrip + Frame | `combo` | Một dải 5 × 15 cm và một ảnh 10 × 15 cm trong khung | 3 ô cho dải và 1 ô cho ảnh khung. Hai thiết kế thành phần riêng. | Dải giấy ảnh bóng và khung gỗ MDF | Đồng bộ phong cách cho hai thành phần. Bản đầu không có QR. |

**Đầu vào cho Vanh:** dùng các ID, loại sản phẩm và khổ in đã được nhóm thống nhất. `photoUploadGroups[].count` là số ô ban đầu của cấu hình đang hiển thị. Với SP4 và SP6, `allowMore` cho biết có thể thêm ảnh. SP4 và SP6 giới hạn lần lượt 4 và 8 ô. Camera, tải ảnh và Studio áp dụng cùng giới hạn theo [bảng template và file in của Vanh](vanh-thiet-ke-studio.md#3-thông-số-mẫu-và-xuất-in). Phần này chưa xác nhận Kim Anh đã bàn giao mục 1.

**Điểm lệch còn lại ở giao diện:** `js/products.js` vẫn mô tả QR tùy chọn cho SP1 và phần mô tả SP6 chưa nêu đế. Phạm vi tích hợp của bảng này áp dụng SP1 không QR và SP6 kèm đế. Giá, phụ thu và mã biến thể xử lý tại mục 2 khi có dữ liệu được xác nhận.

Đối chiếu [quy cách đã thống nhất](../quyet-dinh-ky-thuat.md#quy-cách-sản-phẩm-để-đối-chiếu), [cấu hình website hiện tại](../../js/products.js) và [bảng template của Vanh](vanh-thiet-ke-studio.md).

## 2. Lựa chọn, giá và phụ kiện

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến, Cường**

Mỗi lựa chọn có mã, sản phẩm, kích thước/chất liệu, giá thực dùng; phụ kiện ghi đi kèm hay mua thêm, tiền theo sản phẩm hay theo đơn. Không để giá nhiều lựa chọn trong một đoạn mô tả không đọc được.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. Thuộc tính lọc

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến**

Tách năm thuộc tính loại/khổ/chất liệu/giá/chủ đề thành dữ liệu riêng. Ghi miền giá trị và cách lấy giá để lọc; không chỉ dùng danh mục hiện có.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 4. Yêu cầu trang sản phẩm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến**

Ghi thông tin cố định, phần khách chọn, thay giá theo lựa chọn, số lượng, phụ kiện, nút mở Studio, điều kiện thêm giỏ, ảnh lỗi và danh sách rỗng. Ghi dữ liệu gửi Studio/giỏ.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 5. Danh sách tài nguyên và nguồn

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Quyên, Cường, Huy**

Mở đủ 24 ảnh gallery, không báo thiếu toàn bộ khi ảnh đã có. Bảng ID sản phẩm/vai trò ảnh/đường dẫn/nguồn/đạt hay cần bổ sung. Kiểm tra đế, combo, phụ kiện, logo và liên hệ. Giữ đường dẫn còn đúng; ghi đường dẫn thay thế nếu đổi.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.1; 2.1.1–2.1.5; 2.6.1 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
