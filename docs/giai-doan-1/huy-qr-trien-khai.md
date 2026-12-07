# Huy — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Đặc tả QR và trang kỷ niệm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vanh, Quyên, Quang, Cường**

Lập ba bảng: dữ liệu (mã trang/chủ sở hữu/thiết kế hoặc đơn/ảnh/lời nhắn/nhạc/trạng thái/link); quyền tạo-xem-sửa-tắt; vòng đời tạo-kích hoạt-hủy/lưu. Chỉ sản phẩm 7 dùng QR ở bản đầu. Tách nội dung chia sẻ khỏi ảnh nguồn/đơn/địa chỉ. Chính sách chưa rõ phải ghi câu hỏi, người quyết định và bên bị chặn.

**Kết quả cần điền:**

**Trạng thái:** Bản đặc tả Giai đoạn 1 để đối chiếu và bàn giao. Các nội dung ghi “Đề xuất” hoặc “Chờ xác nhận” cần được chủ phần việc xác nhận trước khi triển khai phần phụ thuộc.

### Phạm vi và điểm nối

QR kỷ niệm của bản đầu áp dụng cho **sản phẩm 7 — Dải ảnh + QR Digital Keepsake, khổ 5 × 15 cm**. QR dẫn đến trang web có ảnh được chọn để chia sẻ, lời nhắn và nhạc nền nếu có. Sản phẩm 1 và các sản phẩm khác trong bản đầu để trống `memory_id`. Video và đường tải tạm nằm ngoài phạm vi bàn giao này (Q05).

Trang kỷ niệm có định danh nội bộ `memory_id` dạng `INT` để Quyên liên kết giỏ/đơn. Mã công khai trong URL là một giá trị riêng, khó đoán. Mã QR chỉ chứa URL HTTPS của trang kỷ niệm. Ảnh nguồn, cấu hình Studio, dữ liệu đơn, địa chỉ và thanh toán thuộc các phần dữ liệu riêng tư.

### 1.1. Dữ liệu đề xuất

Tên trường dưới đây dùng để đối chiếu với Quyên, Vanh và Yến. Huy chốt tên bảng, kiểu cột và ràng buộc trong từ điển dữ liệu sau khi đối chiếu với các chủ module. Yến bàn giao phần CSDL GĐ1 đã làm và phụ trách kết nối `mssql`/pool. Mọi giá trị ví dụ đều là dữ liệu thử.

| Trường | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Quy tắc kiểm tra | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `memory_id` | Định danh nội bộ của trang | `INT` | Có khi lưu trang | Duy nhất, do hệ thống sinh. Giỏ và dòng đơn lưu cùng định danh này. | `71` |
| `owner_user_id` | Tài khoản sở hữu trang | `INT` | Có | Lấy từ tài khoản đã xác thực. Backend đối chiếu quyền khi xem riêng, sửa hoặc đổi trạng thái. | `12` |
| `public_code` | Mã dùng trong URL chia sẻ | Chuỗi | Có khi tạo link | Do backend sinh, duy nhất và khó đoán. Là giá trị của tham số `:shareCode` trong `GET /api/memories/shared/:shareCode`. `memory_id` là mã nội bộ. Quy tắc giữ hoặc đổi mã sau cập nhật thuộc Q06. | `ma-gia-lap` |
| `design_id` | Thiết kế sản phẩm 7 gắn với trang | `INT` | Có khi liên kết Studio hoặc giỏ | Thiết kế tồn tại, thuộc cùng chủ và đúng sản phẩm 7. | `101` |
| `version_id` | Phiên bản thiết kế gắn với giỏ/dòng đơn | `INT` | Có khi bàn sang giỏ/đơn | Thuộc đúng `design_id`. Giỏ và dòng đơn tham chiếu bộ `design_id`, `version_id`, `memory_id` tương ứng. | `501` |
| `shared_photo_ids` | Danh sách ảnh được chủ chọn để chia sẻ, có thứ tự | Danh sách ID | Tùy nội dung | Backend kiểm tra quyền với từng ảnh. Trang công khai chỉ được cung cấp bản ảnh dành cho chia sẻ. Giới hạn ảnh chờ xác nhận. | `[301, 302]` |
| `message` | Lời nhắn hiển thị trên trang | Unicode | Không | Hiển thị dạng văn bản thuần, hỗ trợ tiếng Việt. Giới hạn độ dài chờ xác nhận. | “Chúc mừng sinh nhật!” |
| `music_asset_id` | Tham chiếu nhạc nền | `INT` hoặc rỗng | Không | Chỉ dùng tài nguyên đủ quyền chia sẻ. Người xem chủ động bấm phát. | `204` |
| `share_status` | Trạng thái chia sẻ | Enum | Có | Bộ trạng thái đề xuất gồm `draft`, `active`, `disabled`. Backend kiểm tra trạng thái mỗi lần mở trang hoặc tải nội dung được chia sẻ. | `draft` |
| `share_url` | Đường dẫn HTTPS để sinh QR | URL dẫn xuất | Có khi xuất QR | Backend tạo từ tên miền triển khai và `public_code`. Không dùng URL tải ảnh tạm hoặc lưu trùng toàn bộ URL làm định danh. | `https://example.com/<đường-dẫn>/<mã-chia-sẻ>` |

**Bàn giao cho Quyên và Yến.** Dòng sản phẩm 7 có `memory_id` kiểu `INT`, còn các sản phẩm khác để trống. Studio của Vanh cung cấp cặp `design_id` và `version_id`. Backend kiểm tra trang, chủ sở hữu, sản phẩm và cặp thiết kế/phiên bản khớp nhau trước khi ghi giỏ hoặc tạo đơn. Theo [đặc tả giỏ/đơn của Quyên](quyen-gio-hang-don-hang.md), dòng đơn giữ bộ tham chiếu tại lúc đặt. Sửa giỏ sau đó không đổi liên kết của dòng đơn đã tạo. File in lấy QR từ đúng phiên bản đã duyệt. Việc sửa nội dung trang sau đặt hàng và việc giữ URL trên sản phẩm đã in thuộc Q06.

### 1.2. Quyền thao tác

| Người thực hiện | Tạo và lưu nháp | Xem | Sửa nội dung | Bật hoặc tắt chia sẻ |
| --- | --- | --- | --- | --- |
| Khách hàng đã đăng nhập, là chủ trang | Có, cho thiết kế sản phẩm 7 của mình | Xem riêng và xem trước trang của mình | Sửa bản nháp của mình. Điều kiện sửa sau đặt hàng chờ Q06. | Thực hiện theo quy tắc kích hoạt và ngừng chia sẻ sau khi Q06 được xác nhận. |
| Người có link hoặc quét QR | Không | Chỉ xem ảnh chia sẻ, lời nhắn và nhạc của trang đang được phép chia sẻ, theo điều kiện truy cập của Q06. | Không | Không |
| Admin | Không tạo thay khách theo bản này | Theo quyền vận hành do Quang và Cường xác nhận. | Chưa đề xuất quyền sửa nội dung thay khách. | Quyền tắt vì lý do quản trị, nếu cần, chờ Quang và Cường xác nhận. |

Backend lấy danh tính chủ trang từ phiên đã xác thực và đối chiếu quyền với cả trang lẫn tài nguyên. Người quét QR chỉ nhận nội dung được phép chia sẻ. Link sai, trang nháp hoặc trang đã ngừng chia sẻ chỉ hiện thông báo chung “Trang kỷ niệm không khả dụng”. [Đặc tả quyền của Quang tại PR #13](https://github.com/huytran31241023748-code/Memoria-Lab/pull/13) được dùng để đối chiếu quyền sở hữu và ca thử đổi ID sang tài nguyên của tài khoản khác. Cơ chế chia sẻ và kích hoạt vẫn chờ Q06, thời hạn lưu theo Q07.

### 1.3. Vòng đời chia sẻ đề xuất

| Bước | Điều kiện và thao tác | Kết quả |
| --- | --- | --- |
| Tạo và lưu nháp | Chủ trang đăng nhập, chọn thiết kế sản phẩm 7, chọn ảnh chia sẻ và nhập nội dung. | Sinh `memory_id` để chủ trang có thể xem trước. Nếu đã có URL để thử QR, người ngoài vẫn chưa xem được trang. |
| Liên kết Studio → giỏ → đơn | Backend xác minh chủ, sản phẩm và phiên bản. Quyên nhận `memory_id` cùng `design_id` và `version_id`. | Giỏ liên kết đúng trang. Khi đặt hàng, dòng đơn giữ bộ tham chiếu của đơn. Việc lưu giỏ hoặc tạo đơn chưa tự đổi trạng thái chia sẻ. |
| Kích hoạt | Hoàn tất kiểm tra nội dung, quyền và điều kiện nghiệp vụ được duyệt ở Q06. | Chuyển sang `active`. Người quét QR thấy đúng nội dung được phép chia sẻ. |
| Cập nhật nội dung | Chủ trang thực hiện trong phạm vi và thời điểm được Q06 cho phép. | Chỉ cập nhật nội dung được phép. Dòng đơn và phiên bản dùng để duyệt/in giữ nguyên tham chiếu. |
| Ngừng chia sẻ | Người có quyền tắt theo Q06 thực hiện. | Đề xuất chuyển sang `disabled`. Link cũ và đường dẫn nội dung chia sẻ ngừng phục vụ người xem. Việc lưu hoặc xóa dữ liệu thực hiện theo Q07 sau khi được chốt. |

### Điểm còn chờ xác nhận

| Điểm cần chốt | Người phối hợp | Phần phụ thuộc |
| --- | --- | --- |
| **Q06.** Điều kiện mở link, có cần mã bảo vệ không, thời điểm kích hoạt, quyền sửa/tắt sau đặt hàng, quy tắc giữ URL và bật lại sau khi tắt. | Huy tổng hợp với Quang, Quyên và Cường. | Phân quyền backend, giao diện trang kỷ niệm và quản trị. |
| **Q07.** Thời hạn lưu trang và ảnh chia sẻ, xử lý khi hủy đơn hoặc hết hạn, cách ngừng cấp ảnh công khai và quy tắc dọn file. | Huy phối hợp Yến và Quyên. | Lưu trữ và vòng đời dữ liệu. |
| **Q08.** Kích thước QR khi in, vùng an toàn, độ phân giải và tiêu chí thử quét trên sản phẩm 7 khổ 5 × 15 cm. | Huy phối hợp Vanh, đối chiếu quy cách sản phẩm với Kim Anh. | Template, xuất PNG và nghiệm thu bản in. |

### Ca nghiệm thu dự kiến

- Tạo trang cho sản phẩm 7, dùng bộ dữ liệu thử `design_id=101`, `version_id=501`, `memory_id=71`. Xác nhận giỏ và dòng đơn giữ cùng bộ tham chiếu. Thử trang sai chủ, sai phiên bản và sản phẩm ngoài phạm vi.
- Mở cùng link khi ở trạng thái nháp, đang chia sẻ và đã tắt. Chỉ trạng thái được phép mới trả đúng ảnh chia sẻ, lời nhắn và nhạc. Sau khi tắt, thử cả link trang và đường dẫn tài nguyên chia sẻ.
- Đối chiếu QR trong PNG với URL của đúng dòng đơn. Thử quét bản in trên điện thoại sau khi chốt thông số Q08. Kết quả ghi theo lần kiểm thử thực tế.

Căn cứ đối chiếu gồm [yêu cầu FR-MEM và Q05–Q08](../../REQUIREMENTS.md), [quy trình nghiệp vụ](../business-workflow.md), [quyết định kỹ thuật](../quyet-dinh-ky-thuat.md), [đặc tả của Quyên](quyen-gio-hang-don-hang.md), [đặc tả của Vanh](vanh-thiet-ke-studio.md) và [PR ma trận quyền của Quang](https://github.com/huytran31241023748-code/Memoria-Lab/pull/13).

## 2. Nền tảng triển khai và dịch vụ cần dùng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Yến, Vũ Huy, cả nhóm**

Điền bảng dịch vụ, mục đích, khả năng chạy Node/SQL, tài khoản quản lý, chi phí dự kiến, tình trạng và việc còn thiếu. Không coi GitHub Pages là nơi chạy backend. Đối chiếu URL callback, quyền file và email; không đưa thông tin bí mật vào bảng.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. Các điểm đã thống nhất và thay đổi cần áp dụng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm**

Đối chiếu trường/mã giữa tám bản đặc tả. Ghi điểm lệch, quyết định, người sửa, phiên bản áp dụng và người nhận. Xác định baseline e2ed963ca242f269c519ff71d7534ad1d7145f9f cho phần phân tích hiện trạng. Cập nhật quy ước sau khi chủ nghiệp vụ xác nhận.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.2; 1.4; 2.6.6 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
