# Huy — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Đặc tả QR và trang kỷ niệm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vanh, Quyên, Quang, Cường**

Lập ba bảng: dữ liệu (mã trang/chủ sở hữu/thiết kế hoặc đơn/ảnh/lời nhắn/nhạc/trạng thái/link); quyền tạo-xem-sửa-tắt; vòng đời tạo-kích hoạt-hủy/lưu. Chỉ sản phẩm 7 dùng QR ở bản đầu. Tách nội dung chia sẻ khỏi ảnh nguồn/đơn/địa chỉ. Quy tắc vận hành bản đầu áp dụng theo Q06–Q08 tại mục 1.3.

**Kết quả cần điền:**

**Trạng thái:** Đặc tả Giai đoạn 1 đã chốt để triển khai chính sách QR cho SP7.

### Phạm vi và điểm nối

QR kỷ niệm của bản đầu áp dụng cho **sản phẩm 7 — Dải ảnh + QR Digital Keepsake, khổ 5 × 15 cm**. QR dẫn đến trang web có ảnh được chọn để chia sẻ, lời nhắn và nhạc nền nếu có. Sản phẩm 1 và các sản phẩm khác trong bản đầu để trống `memory_id`. Video và đường tải tạm nằm ngoài phạm vi bàn giao này (Q05).

Trang kỷ niệm có định danh nội bộ `memory_id` dạng `INT` để Quyên liên kết giỏ/đơn. Mã công khai trong URL là một giá trị riêng, khó đoán. Mã QR chỉ chứa URL HTTPS của trang kỷ niệm. Ảnh nguồn, cấu hình Studio, dữ liệu đơn, địa chỉ và thanh toán thuộc các phần dữ liệu riêng tư.

### 1.1. Dữ liệu đề xuất

Tên trường dưới đây dùng để đối chiếu với Quyên, Vanh và Yến. Huy chốt tên bảng, kiểu cột và ràng buộc trong từ điển dữ liệu sau khi đối chiếu với các chủ module. Yến bàn giao phần CSDL GĐ1 đã làm và phụ trách kết nối `mssql`/pool. Mọi giá trị ví dụ đều là dữ liệu thử.

| Trường | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Quy tắc kiểm tra | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `memory_id` | Định danh nội bộ của trang | `INT` | Có khi lưu trang | Duy nhất, do hệ thống sinh. Giỏ và dòng đơn lưu cùng định danh này. | `71` |
| `owner_user_id` | Tài khoản sở hữu trang | `INT` | Có | Lấy từ tài khoản đã xác thực. Backend đối chiếu quyền khi xem riêng, sửa hoặc đổi trạng thái. | `12` |
| `public_code` | Mã dùng trong URL chia sẻ | Chuỗi | Có khi tạo link | Do backend sinh, duy nhất và khó đoán. Là giá trị của tham số `:shareCode` trong `GET /api/memories/shared/:shareCode`. `memory_id` là mã nội bộ. Sinh một lần với ít nhất 128 bit ngẫu nhiên. Giữ cùng mã và URL sau khi sửa nội dung, tạm tắt hoặc bật lại. | `ma-gia-lap` |
| `design_id` | Thiết kế sản phẩm 7 gắn với trang | `INT` | Có khi liên kết Studio hoặc giỏ | Thiết kế tồn tại, thuộc cùng chủ và đúng sản phẩm 7. | `101` |
| `version_id` | Phiên bản thiết kế gắn với giỏ/dòng đơn | `INT` | Có khi bàn sang giỏ/đơn | Thuộc đúng `design_id`. Giỏ và dòng đơn tham chiếu bộ `design_id`, `version_id`, `memory_id` tương ứng. | `501` |
| `shared_photo_ids` | Danh sách ảnh được chủ chọn để chia sẻ, có thứ tự | Danh sách ID | Tùy nội dung | Backend kiểm tra quyền với từng ảnh. Trang công khai chỉ được cung cấp bản ảnh dành cho chia sẻ. Giới hạn ảnh chờ xác nhận. | `[301, 302]` |
| `message` | Lời nhắn hiển thị trên trang | Unicode | Không | Hiển thị dạng văn bản thuần, hỗ trợ tiếng Việt. Giới hạn độ dài chờ xác nhận. | “Chúc mừng sinh nhật!” |
| `music_asset_id` | Tham chiếu nhạc nền | `INT` hoặc rỗng | Không | Chỉ dùng tài nguyên đủ quyền chia sẻ. Người xem chủ động bấm phát. | `204` |
| `share_status` | Trạng thái chia sẻ | Enum | Có | Bộ trạng thái gồm `draft`, `active`, `disabled`. Backend kiểm tra trạng thái mỗi lần mở trang hoặc tải nội dung được chia sẻ. | `draft` |
| `share_url` | Đường dẫn HTTPS để sinh QR | URL dẫn xuất | Có khi xuất QR | Backend tạo từ tên miền triển khai và `public_code`. Không dùng URL tải ảnh tạm hoặc lưu trùng toàn bộ URL làm định danh. | `https://example.com/<đường-dẫn>/<mã-chia-sẻ>` |

**Bàn giao cho Quyên và Yến.** Dòng sản phẩm 7 có `memory_id` kiểu `INT`, còn các sản phẩm khác để trống. Studio của Vanh cung cấp cặp `design_id` và `version_id`. Backend kiểm tra trang, chủ sở hữu, sản phẩm và cặp thiết kế/phiên bản khớp nhau trước khi ghi giỏ hoặc tạo đơn. Theo [đặc tả giỏ/đơn của Quyên](quyen-gio-hang-don-hang.md), dòng đơn giữ bộ tham chiếu tại lúc đặt. Sửa giỏ sau đó không đổi liên kết của dòng đơn đã tạo. File in lấy QR từ đúng phiên bản đã duyệt. Thực hiện sửa nội dung và giữ URL sau đặt hàng theo Q06 dưới đây.

### 1.2. Quyền thao tác

| Người thực hiện | Tạo và lưu nháp | Xem | Sửa nội dung | Bật hoặc tắt chia sẻ |
| --- | --- | --- | --- | --- |
| Chủ trang đã đăng nhập | Có, cho thiết kế SP7 của mình | Xem riêng và xem trước | Đổi ảnh chia sẻ, lời nhắn và nhạc trong thời gian còn hiệu lực, kể cả sau đặt hàng | Chủ động bật khi đủ điều kiện, tạm tắt và bật lại theo Q06 |
| Người có link hoặc quét QR | Không | Chỉ xem ảnh đã chọn để chia sẻ, lời nhắn và nhạc được phép của trang đang hoạt động | Không | Không |
| Admin | Không | Chỉ dùng dữ liệu và file in được cấp quyền trong quy trình duyệt đơn | Không | Không có thao tác bật/tắt QR thủ công trong bản đầu |

Backend lấy chủ trang từ phiên đăng nhập và kiểm tra quyền trên từng trang, thiết kế và tài nguyên. [PR ma trận quyền của Quang](https://github.com/huytran31241023748-code/Memoria-Lab/pull/13) dùng để đối chiếu ca thử đổi ID sang tài nguyên của tài khoản khác.

### 1.3. Quy định chia sẻ và lưu dữ liệu đã chốt

#### Q06. Kích hoạt, quyền xem và URL

- Khi chủ lưu trang nháp cho SP7, backend tạo `memory_id` và `public_code`. QR dùng URL HTTPS cố định của trang trên tên miền triển khai ổn định. Lưu giỏ, đặt đơn hoặc xuất PNG giữ trạng thái `draft` nếu chủ chưa bật chia sẻ.
- Chủ trang đăng nhập và chủ động bật sau khi phiên bản in tương ứng được duyệt và đơn đủ điều kiện sản xuất theo [quy tắc đơn hàng của Vũ Huy](vu-huy-thanh-toan-van-chuyen.md). VNPay cần thanh toán thành công đã được backend xác minh. COD đủ điều kiện vẫn có thể bật khi tiền hàng chưa được thu.
- Người có URL hợp lệ xem được phần đã chia sẻ khi trang `active`, còn hạn và đơn chưa hủy. Bản đầu dùng URL khó đoán và không yêu cầu đăng nhập hay PIN cho người nhận. Nhạc phát theo thao tác. Ảnh nguồn, dữ liệu Studio, đơn hàng, địa chỉ và thanh toán vẫn thuộc phạm vi riêng tư.
- Sau khi đặt hàng, chủ có thể chỉnh nội dung chia sẻ mà giữ nguyên bộ `design_id`, `version_id`, `memory_id` của dòng đơn và URL trên bản in. Chủ có thể chuyển trang đang bật sang `disabled` để tạm tắt và bật lại trong thời hạn nếu đơn còn đủ điều kiện. Các thao tác này không đặt lại hạn.
- Kiểm tra trạng thái, hạn và quyền ở mỗi lượt truy cập công khai, gồm cả ảnh và nhạc. Tài nguyên chia sẻ được cấp qua tuyến kiểm tra trạng thái và trả `Cache-Control: no-store`. Link sai, nháp, tạm tắt, đã hủy hoặc hết hạn hiển thị chung “Trang kỷ niệm không khả dụng”.

#### Q07. Thời hạn và xử lý hủy đơn

| Trường hợp | Mốc áp dụng | Xử lý |
| --- | --- | --- |
| Nháp chưa gắn với dòng đơn | 7 ngày kể từ lần cập nhật cuối | Hết hạn thì khóa trang. Dọn bản sao chỉ dùng để chia sẻ trong vòng 7 ngày sau khi khóa. Kiểm tra tham chiếu giỏ trước khi dọn và yêu cầu làm mới trang nếu khách đặt hàng với nháp đã hết hạn. |
| Nháp đã gắn với dòng đơn | Chờ kích hoạt hoặc đơn bị hủy | Giữ tham chiếu để duyệt và in. |
| Trang từng được kích hoạt, kể cả khi chủ tạm tắt | 180 ngày kể từ lần kích hoạt đầu tiên | Ghi thời điểm kích hoạt đầu và hạn hết hiệu lực. Hết hạn thì khóa ngay việc xem trang và tài nguyên. Dọn bản sao chỉ dùng để chia sẻ trong vòng 7 ngày sau khi khóa. |
| Đơn đã hủy | Ngay khi trạng thái hủy có hiệu lực | Khóa chia sẻ ở mọi trạng thái, kể cả link ảnh và nhạc, và chặn bật lại. Dọn bản sao chỉ dùng để chia sẻ trong vòng 7 ngày. |

Mã công khai đã cấp không được cấp lại cho trang khác. Giữ định danh và liên kết cần để truy vết dòng đơn, phiên bản và file in. Khi dọn file, kiểm tra các tham chiếu còn hiệu lực để giữ tài nguyên dùng chung. Q07 tại đây áp dụng riêng cho trang QR và bản sao chia sẻ của SP7.

#### Q08. Bàn giao QR cho Studio và in

Dùng [quy cách PNG và vùng QR trong tệp Vanh](vanh-thiet-ke-studio.md#3-thông-số-mẫu-và-xuất-in). QR trong PNG dùng đúng `share_url` của `memory_id` trên dòng đơn và lấy từ phiên bản đã duyệt.

### Ca nghiệm thu

- Thử hai tài khoản với SP7. Xác nhận đúng bộ định danh trên giỏ và dòng đơn, từ chối trang sai chủ, sai phiên bản hoặc sai sản phẩm.
- Thử bật trước và sau duyệt với VNPay chưa xác minh/đã xác minh và COD đủ điều kiện. Kiểm tra thao tác sửa nội dung, tạm tắt và bật lại giữ cùng URL, tham chiếu và hạn.
- Thử link trang và link tài nguyên trong từng trạng thái, kể cả đơn hủy, hết hạn và link sai. Mô phỏng mốc 7 ngày, 180 ngày và tác vụ dọn để xác nhận khóa ngay, giữ đúng tham chiếu và dọn đúng loại bản sao.
- Đối chiếu QR trong PNG với đúng URL trên dòng đơn. Thử bản in vật lý theo tiêu chí trong tệp Vanh và ghi kết quả thực tế.

Căn cứ đối chiếu gồm [yêu cầu FR-MEM và Q05–Q08](../../REQUIREMENTS.md), [quy trình nghiệp vụ](../business-workflow.md), [quyết định kỹ thuật](../quyet-dinh-ky-thuat.md), [đặc tả của Quyên](quyen-gio-hang-don-hang.md), [đặc tả của Vanh](vanh-thiet-ke-studio.md) và [PR ma trận quyền của Quang](https://github.com/huytran31241023748-code/Memoria-Lab/pull/13).

## 2. Nền tảng triển khai và dịch vụ cần dùng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Yến, Vũ Huy, cả nhóm**

Điền bảng dịch vụ, mục đích, khả năng chạy Node/SQL, tài khoản quản lý, chi phí dự kiến, tình trạng và việc còn thiếu. Không coi GitHub Pages là nơi chạy backend. Đối chiếu URL callback, quyền file và email; không đưa thông tin bí mật vào bảng.

**Kết quả bàn giao**

Ứng dụng dùng HTML/CSS/JavaScript, Node.js/Express và Konva.js. Backend kết nối SQL Server qua `mssql`. SSMS dùng để quản trị CSDL. Vercel là nền tảng triển khai ứng dụng. GitHub Pages phục vụ giao diện tĩnh hiện có.

| Dịch vụ | Mục đích và hiện trạng | Đầu mối và phần còn chờ | Chi phí dự kiến |
| --- | --- | --- | --- |
| Vercel | Chạy frontend và backend Express. Bảng phiên bản chưa có URL môi trường dùng chung đã kiểm tra. | Huy quản lý triển khai, cấu hình dự án và bàn URL HTTPS cho nhóm, QR và VNPay. | Chờ xác nhận gói sử dụng. |
| SQL Server | Lưu dữ liệu nghiệp vụ và tham chiếu file. Yến đã ghi nhận kết nối SQL Server thành công trên máy local. | Huy thiết lập máy chủ mà Vercel kết nối được và chốt cấu trúc CSDL. Yến bàn lớp kết nối `mssql`/pool và cấu hình mẫu. Các chủ module bàn script SQL và dữ liệu thử của phần mình. | Chờ chọn máy chủ hoặc gói dịch vụ. |
| Kho file riêng | Lưu ảnh nguồn, ảnh xem trước và PNG in. Backend xác thực quyền, cấp quyền ghi có hạn và lưu `file_id` cùng metadata. | Yến bàn phương án kho, cấu hình mẫu và cách kiểm tra quyền đọc/ghi. Huy cấu hình giá trị thật trong môi trường triển khai. | Chờ chọn nhà cung cấp và xác định dung lượng. |
| Email qua SMTP | Phục vụ khôi phục mật khẩu và xác nhận đơn. Repo đã có tên biến SMTP mẫu. | Yến bàn phương án SMTP, địa chỉ gửi thử và cách kiểm tra. Huy cấu hình thông tin kết nối trên môi trường triển khai. | Chờ gói dịch vụ và hạn mức gửi. |
| VNPay Sandbox | Thử luồng thanh toán. Repo đã có tên biến mã merchant, khóa bí mật, Return URL và IPN URL. | Vũ Huy xác nhận tài khoản Sandbox, bàn thông tin cấu hình qua kênh riêng và kiểm tra callback. Huy cung cấp URL HTTPS và cấu hình giá trị thật trong môi trường triển khai. | Chi phí vận hành thực tế chưa xác nhận. |

**Điều kiện bàn giao môi trường thử**

- Huy ghi URL HTTPS, mã commit và kết quả kiểm tra vào [bảng phiên bản triển khai](../trien-khai/phien-ban.md). Thử `GET /api/health` để xác nhận ứng dụng phản hồi và `GET /api/ready` để xác nhận kết nối SQL. Chạy schema và seed trên CSDL thử để kiểm tra cấu trúc nghiệp vụ riêng.
- Kiểm tra tải và đọc file theo quyền, rồi gửi email thử. Tệp riêng dùng kho bền vững. SQL Server lưu metadata và tham chiếu tài nguyên.
- Vũ Huy kiểm tra Return và IPN trên URL môi trường do Huy bàn, tương ứng với `/api/payments/vnpay/return` và `/api/payments/vnpay/ipn`. Ghép URL HTTPS ổn định với đường dẫn trang kỷ niệm khi tạo QR cho SP7.
- Chỉ ghi hạng mục đã chạy vào bảng bàn giao. Giá trị bí mật được lưu trong môi trường triển khai và bàn qua kênh riêng.

Đối chiếu [quyết định kỹ thuật](../quyet-dinh-ky-thuat.md), [hướng dẫn Vercel](../trien-khai/vercel.md), [đầu vào của Yến](yen-nen-tang-figma.md#4-kết-nối-và-kiểm-tra-nền-tảng) và [kiểm tra Sandbox của Vũ Huy](vu-huy-thanh-toan-van-chuyen.md#5-cấu-hình-vnpay-sandbox).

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
