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

Backend lấy chủ trang từ phiên đăng nhập và kiểm tra quyền trên từng trang, thiết kế và tài nguyên. [Ma trận quyền tài khoản trên main](quang-tai-khoan-phan-quyen.md) dùng để đối chiếu ca thử đổi ID sang tài nguyên của tài khoản khác.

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

Căn cứ đối chiếu gồm [yêu cầu FR-MEM và Q05–Q08](../../REQUIREMENTS.md), [quy trình nghiệp vụ](../business-workflow.md), [quyết định kỹ thuật](../quyet-dinh-ky-thuat.md), [đặc tả của Quyên](quyen-gio-hang-don-hang.md), [đặc tả của Vanh](vanh-thiet-ke-studio.md) và [ma trận quyền tài khoản trên main](quang-tai-khoan-phan-quyen.md).

## 2. Nền tảng triển khai và dịch vụ cần dùng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Yến, Vũ Huy, cả nhóm**

Điền bảng dịch vụ, mục đích, khả năng chạy Node/SQL, tài khoản quản lý, chi phí dự kiến, tình trạng và việc còn thiếu. Không coi GitHub Pages là nơi chạy backend. Đối chiếu URL callback, quyền file và email; không đưa thông tin bí mật vào bảng.

**Kết quả bàn giao**

Ứng dụng dùng HTML/CSS/JavaScript, Node.js/Express và Konva.js. Backend kết nối SQL Server qua `mssql`. SSMS dùng để quản trị CSDL. Vercel là nền tảng triển khai ứng dụng. GitHub Pages phục vụ giao diện tĩnh hiện có.

| Dịch vụ | Mục đích và hiện trạng | Đầu mối và phần còn chờ | Chi phí dự kiến |
| --- | --- | --- | --- |
| Vercel | Chạy frontend và backend Express. Bảng phiên bản chưa có URL môi trường dùng chung đã kiểm tra. | Huy quản lý triển khai, cấu hình dự án và bàn URL HTTPS cho nhóm, QR và VNPay. | Chờ xác nhận gói sử dụng. |
| **Azure SQL Database – General Purpose serverless (đề xuất)** | CSDL SQL dùng chung qua `mssql`, quản trị bằng SSMS. Yến đã thử SQL Server Express trên máy local. Kiểm tra script của nhóm trên Azure SQL Database trước khi bàn giao. | Huy quản lý Azure và cấu hình kết nối Vercel. Yến bàn lớp `mssql`/pool, cấu hình mẫu và cùng thử truy vấn. | Gói miễn phí nếu subscription đủ điều kiện, 100.000 vCore-giây và 32 GB dữ liệu mỗi tháng. Chọn tạm dừng khi hết hạn mức. Chi phí mạng Vercel tính riêng. |
| **Cloudflare R2 Standard – bucket riêng (đề xuất)** | Lưu ảnh nguồn, preview và PNG in. Trình duyệt tải trực tiếp bằng URL ghi có thời hạn do backend cấp. SQL giữ `file_id`, khóa đối tượng và metadata theo quyền. | Huy quản lý tài khoản/bucket và biến môi trường. Yến bàn kết nối S3-compatible, cấu hình CORS và kiểm tra quyền đọc/ghi. | 10 GB-tháng lưu trữ Standard miễn phí cùng hạn mức thao tác. Theo dõi dung lượng và số thao tác có tính phí. |
| **Brevo SMTP – Free (đề xuất)** | Gửi email xác nhận đơn và khôi phục mật khẩu qua `smtp-relay.brevo.com` cổng `587` với STARTTLS. | Huy quản lý tài khoản và quyền DNS của tên miền gửi. Yến cấu hình sender đã xác minh, tích hợp SMTP và gửi thử. Hai bên kiểm tra kết quả từ Vercel. | Gói Free công bố tối đa 300 lượt gửi/ngày. Chi phí tên miền tính riêng nếu nhóm chưa có. |
| VNPay Sandbox | Thử luồng thanh toán. Repo đã có tên biến mã merchant, khóa bí mật, Return URL và IPN URL. | Vũ Huy xác nhận tài khoản Sandbox, bàn thông tin cấu hình qua kênh riêng và kiểm tra callback. Huy cung cấp URL HTTPS và cấu hình giá trị thật trong môi trường triển khai. | Chi phí vận hành thực tế chưa xác nhận. |

### Đề xuất chốt dịch vụ dùng chung

[Đầu vào mục 4 của Yến](yen-nen-tang-figma.md#4-kết-nối-và-kiểm-tra-nền-tảng) có kết quả kết nối SSMS và chạy `npm run db:check` với SQL Server Express trên máy local. Kết quả xác nhận lớp kết nối hoạt động trên môi trường đó. Ba dịch vụ trong bảng là phương án đề xuất cho môi trường dùng chung, chờ thiết lập và kiểm tra thực tế ở Giai đoạn 2.

- **Kết nối SQL từ Vercel.** Giữ các biến `SQL_SERVER`, `SQL_PORT`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`. Kết nối Azure dùng TLS với `SQL_ENCRYPT=true` và `SQL_TRUST_SERVER_CERTIFICATE=false`. Chỉ cho phép IP được duyệt qua tường lửa Azure. Nếu dùng Vercel Static IPs, kiểm tra gói Pro và ngân sách trước khi bật. Tài liệu Vercel công bố phụ phí 100 USD/tháng mỗi project trên Pro, cộng phí truyền dữ liệu. Nếu nhóm chưa có đường kết nối được duyệt, có thể thử CSDL từ máy phát triển với IP được cấp quyền và ghi rõ Vercel chưa kết nối SQL. [Gói Azure SQL](https://learn.microsoft.com/en-us/azure/azure-sql/database/free-tier?view=azuresql) · [Vercel Static IPs](https://vercel.com/docs/networking/static-ips).
- **Lưu và đọc file.** Cấu hình bucket riêng, CORS theo đúng địa chỉ ứng dụng và biến cho tài khoản R2, tên bucket và khóa truy cập giới hạn quyền. Backend chỉ xác nhận tham chiếu khi file đúng quyền, loại và dung lượng. Giữ giới hạn ảnh nguồn **10 MB/ảnh** và **20 MiB/PNG in**. Quyền đọc file riêng và quyền xem nội dung QR áp dụng theo đặc tả từng module. [URL có chữ ký](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [CORS](https://developers.cloudflare.com/r2/buckets/cors/) · [Bảng giá R2](https://developers.cloudflare.com/r2/pricing/).
- **Gửi email.** Giữ các biến `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` đang có trong cấu hình mẫu. Yến bổ sung cấu hình địa chỉ gửi đã xác minh và kiểm tra tên miền trước khi gửi thử email xác nhận đơn và khôi phục mật khẩu. Huy nhập thông tin thật vào môi trường Vercel. [Cấu hình SMTP Brevo](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP) · [Hạn mức Free](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan).

**Điều kiện bàn giao môi trường thử**

- Huy ghi URL HTTPS, mã commit và kết quả kiểm tra vào [bảng phiên bản triển khai](../trien-khai/phien-ban.md). Thử `GET /api/health` để xác nhận ứng dụng phản hồi và `GET /api/ready` để xác nhận kết nối SQL. Chạy schema và seed trên CSDL thử để kiểm tra cấu trúc nghiệp vụ riêng.
- Kiểm tra tải và đọc file theo quyền, rồi gửi email thử. Tệp riêng dùng kho bền vững. SQL Server lưu metadata và tham chiếu tài nguyên.
- Vũ Huy kiểm tra Return và IPN trên URL môi trường do Huy bàn, tương ứng với `/api/payments/vnpay/return` và `/api/payments/vnpay/ipn`. Ghép URL HTTPS ổn định với đường dẫn trang kỷ niệm khi tạo QR cho SP7.
- Chỉ ghi hạng mục đã chạy vào bảng bàn giao. Giá trị bí mật được lưu trong môi trường triển khai và bàn qua kênh riêng.

Đối chiếu [quyết định kỹ thuật](../quyet-dinh-ky-thuat.md), [hướng dẫn Vercel](../trien-khai/vercel.md), [đầu vào của Yến](yen-nen-tang-figma.md#4-kết-nối-và-kiểm-tra-nền-tảng) và [kiểm tra Sandbox của Vũ Huy](vu-huy-thanh-toan-van-chuyen.md#5-cấu-hình-vnpay-sandbox).

## 3. Các điểm đã thống nhất và thay đổi cần áp dụng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm**

Đối chiếu trường/mã giữa tám bản đặc tả. Ghi điểm lệch, quyết định, người sửa, phiên bản áp dụng và người nhận. Xác định baseline e2ed963ca242f269c519ff71d7534ad1d7145f9f cho phần phân tích hiện trạng. Cập nhật quy ước sau khi chủ nghiệp vụ xác nhận.

**Kết quả đối chiếu Giai đoạn 1**

Chương 2 phân tích hiện trạng theo bản nền [`e2ed963`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/e2ed963ca242f269c519ff71d7534ad1d7145f9f). Bảng dưới ghi quyết định và thay đổi đã kiểm tra trên `main` đến [`bc0ccce`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/bc0ccced07438697ee6352a965cb1fe02b8d8b99). Mỗi chủ module dùng tệp đặc tả và mã của mình theo các commit được dẫn.

| Điểm lệch hoặc điểm nối | Cách chốt để dùng chung | Tệp đã sửa và commit áp dụng | Người nhận |
| --- | --- | --- | --- |
| Sổ địa chỉ của Quang, checkout của Quyên và vận chuyển của Vũ Huy dùng tên trường khác nhau. `district` có nơi ghi bắt buộc. | Dùng `recipient_phone` và `address_detail` ở checkout, đơn và vận chuyển. Nếu sổ địa chỉ trả `address.phone` và `address.detail`, ánh xạ tại checkout. Số điện thoại là chuỗi 10 chữ số bắt đầu bằng `0`. `district` tùy chọn, dùng `NULL` khi danh mục không có cấp quận/huyện. | Tệp Quyên [`4c90ba0`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/4c90ba0c75bd75b47e0cb741644245463a797480), tệp Vũ Huy [`f9d0bd4`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/f9d0bd47ea75dca160547e1c9c9d120a67136b7b). Ánh xạ có trong đặc tả. | Quang, Quyên, Vũ Huy và Huy khi chốt schema. |
| Danh mục đã chốt SP1 không QR và SP6 kèm đế, nhưng giao diện vẫn có tùy chọn QR cho SP1 và thiếu đế SP6. Giao diện thêm ảnh chưa giới hạn SP4/SP6. | SP1 không có QR. SP6 A5 một mặt, kèm đế. SP4 có 1–4 ô, SP6 có 4–8 ô. SP7 có 3 ô ảnh và vùng QR riêng. Combo SP8 có hai thành phần thiết kế. | Tệp Kim Anh [`73b218b`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/73b218bcbfac315118dba84884273956e6a7e1d3), cấu hình sản phẩm [`d9231c8`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/d9231c807942049315cc48e984be9ad945d17118), giới hạn ô ảnh trên giao diện [`6edb353`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/6edb353ee7d9f2659ca54fc75f1eea94591386a0). | Kim Anh, Vanh, Quyên và Cường. |
| Mã mẫu SP7 và ví dụ khổ in trong đặc tả Studio lệch với danh mục mẫu và quy cách nhóm. | Dùng `TPL-QR-01` cho SP7, khổ 5 × 15 cm. PNG sRGB ở 300 ppi, lề an toàn 3 mm, tối đa 20 MiB mỗi PNG. QR tối thiểu 25 × 25 mm gồm vùng trắng 4 mô-đun mỗi cạnh. Kết quả thử prototype cũ của Vanh giữ nguyên. | Quy cách [`4adeadb`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/4adeadb2c068e743953c59512ee4cbf29c118f3f), mã mẫu và ví dụ áp dụng [`b3eb9f6`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/b3eb9f6314dcce4f77245caa3cde0194a53112f4). | Vanh, Kim Anh, Cường, Huy. |
| Studio từng dùng `file_path` tĩnh, trong khi quy cách triển khai yêu cầu kho riêng. | Thiết kế lưu `file_id`. Backend cấp quyền ghi có thời hạn để tải trực tiếp lên kho riêng và kiểm tra quyền khi đọc. Ảnh đầu vào tối đa 10 MB/ảnh. | Tệp Vanh [`b3eb9f6`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/b3eb9f6314dcce4f77245caa3cde0194a53112f4). Đây là đặc tả cho tích hợp upload. | Yến, Vanh, Huy. |
| Studio, giỏ, dòng đơn và trang QR cần dùng cùng bộ tham chiếu. | Với SP7, `design_id`, `version_id`, `memory_id` đều là `INT`. Backend kiểm tra cùng chủ và đúng thiết kế/phiên bản. File in lấy bản đã duyệt. Chủ trang bật chia sẻ khi đơn đủ điều kiện sản xuất. Sửa nội dung, tạm tắt và bật lại giữ nguyên URL. Nháp chưa gắn đơn giữ 7 ngày từ lần cập nhật cuối, trang đã bật giữ 180 ngày từ lần bật đầu. Hủy đơn hoặc hết hạn khóa chia sẻ ngay. | Tệp Quyên [`7832359`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/78323593f0283ef549d01e472e949f836ac847b7), tệp Huy [`d00c29c`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/d00c29c552f33ceb742ca426e22e3ba05c4ec012). | Quyên, Vanh, Quang, Cường, Yến và Huy. |
| Giỏ có thể có nhiều dòng cùng sản phẩm nhưng khác cấu hình. Xóa theo mã sản phẩm có thể xóa nhiều dòng. | Thao tác trên từng dòng dùng khóa dòng giỏ. Giao diện tĩnh dùng `cartItemId`. Hàm tương thích theo `productId` chỉ đổi hoặc xóa khi có đúng một dòng khớp. | Mã giỏ [`bc22ae4`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/bc22ae4aab18ead8096f6d75facd8ad9c43d4478). | Quyên, Kim Anh và Vanh. |
| Quyên và Vũ Huy cần một nguồn tổng tiền và dùng cùng mã phương thức. Ví dụ cũ còn ghi tên phương thức chữ thường. | Tổng phải trả lấy từ `orders.grand_total` kiểu `DECIMAL(19,0)` theo đồng VND. `amount_due` là tên đọc lại giá trị này. Dùng `COD`/`VNPAY`. COD mới có `payment_status=unpaid` và `collection_status=not_collected`. Đơn COD đủ điều kiện có thể sản xuất sau duyệt và có file in đạt. Chỉ ghi đã thu khi có xác nhận thu COD. | Tệp Quyên [`993998e`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/993998e0e4902d279fedaf1d868d95f11ee55211) và [`4c90ba0`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/4c90ba0c75bd75b47e0cb741644245463a797480), tệp Vũ Huy [`12af52a`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/12af52a12e62d4661e5016727b0a444172eaa4c9). | Quyên, Vũ Huy, Cường và Huy. |
| Quy tắc voucher cũ trả lượt khi một lần VNPay thất bại, trong khi đơn vẫn cho thanh toán lại. | Giữ lượt trên cùng đơn khi một lần VNPay thất bại, bị hủy tại cổng hoặc hết hạn, miễn là đơn còn được thử lại. Trừ lượt khi backend xác nhận VNPay thành công hoặc khi tạo đơn COD thành công. Trả lượt khi đơn bị hủy trước sản xuất hoặc hết hạn chờ thanh toán. | Tệp Quyên [`4c90ba0`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/4c90ba0c75bd75b47e0cb741644245463a797480), tệp Vũ Huy [`f9d0bd4`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/f9d0bd47ea75dca160547e1c9c9d120a67136b7b), tệp Cường [`796139f`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/796139f3e576ce52ee65d776af3beba17e6a39c3). Đây là đặc tả cho tích hợp voucher. | Cường, Quyên, Vũ Huy và Huy. |

**Phần còn chờ khi tích hợp**

| Hạng mục | Việc còn chờ và người xử lý |
| --- | --- |
| Tài khoản và quyền | [Đặc tả tài khoản](quang-tai-khoan-phan-quyen.md) dùng phiên máy chủ qua cookie. [Từ điển dữ liệu](../database/tu-dien-du-lieu.md) ghi ánh xạ `users.user_id` → `req.user.id` và cấu trúc `auth_sessions`. Khi tích hợp, Quang và Huy kiểm tra khóa chủ sở hữu và thao tác theo phiên. Quyên dùng ánh xạ địa chỉ đã ghi trong bảng trên. |
| Combo và duyệt in | [Đặc tả Quyên](quyen-gio-hang-don-hang.md) và [từ điển dữ liệu](../database/tu-dien-du-lieu.md) đã dùng cùng hai cặp `design_id`/`version_id` ở `cart_item_components` và `order_item_components`. Khi tích hợp, đối chiếu khóa của từng thành phần và kiểm tra Cường nhận đủ hai file từ đúng hai bản đã duyệt. |
| Prototype, QR và file | [PR #12 của Vanh](https://github.com/huytran31241023748-code/Memoria-Lab/pull/12) còn mở. Vanh, Huy và Cường thử PNG theo quy cách mới và quét QR trên bản in thật 3/3 lần trên Android và 3/3 lần trên iOS. Huy đối chiếu thao tác bật/bật lại và trường thời hạn QR với API và schema. Yến bàn cấu hình kho và quyền file để kiểm tra luồng `file_id`. |
| Trạng thái và đầu vào tính tiền | Quyên phụ trách trạng thái đơn, Cường phụ trách duyệt thiết kế, Vũ Huy phụ trách thanh toán/COD/vận chuyển, Huy phụ trách trạng thái QR. Cường đối chiếu các nhóm trạng thái trong bảng Admin và cùng Quyên/Vũ Huy thử giữ, trừ, trả lượt voucher. Phí giao và phụ kiện trong ví dụ phải được đối chiếu với bảng giá của Vũ Huy và Kim Anh trước khi dùng làm dữ liệu tích hợp. |
| SQL, API và môi trường | Huy chốt từ điển dữ liệu và cấu trúc SQL chung. Các chủ module đối chiếu tên, kiểu, khóa và dữ liệu thử trong hợp đồng API và script phần mình. Yến bàn `mssql`/pool, kho file và SMTP. Huy cấu hình môi trường thực tế, gồm URL và biến callback. Vũ Huy cung cấp thông số Sandbox, kiểm tra callback và cập nhật đầu mối cấu hình trong tệp thanh toán theo quy ước hiện hành. |

Đối chiếu [quy ước dự án](../QUY_UOC_DU_AN.md), [quyết định kỹ thuật](../quyet-dinh-ky-thuat.md), [từ điển dữ liệu](../database/tu-dien-du-lieu.md) và [hợp đồng API](../api/README.md).

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.2; 1.4; 2.6.6 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Mục 1 – Đặc tả QR và trang kỷ niệm SP7 | [`d00c29c`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/d00c29c552f33ceb742ca426e22e3ba05c4ec012) | Yến, Vanh, Quyên, Quang, Cường | 07/12/2026 | Tích hợp quyền chia sẻ, đối chiếu đúng dòng đơn và kiểm tra QR trên bản in thử. |
| Mục 2 – Nền tảng triển khai và dịch vụ cần dùng | [`bc0ccce`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/bc0ccced07438697ee6352a965cb1fe02b8d8b99) | Yến, Vũ Huy, cả nhóm | 07/12/2026 | URL HTTPS dùng chung và kết quả thử Vercel, SQL Server, kho file, SMTP, VNPay Sandbox ghi trong [bảng phiên bản](../trien-khai/phien-ban.md) khi có bằng chứng. |
| Mục 3 – Đối chiếu dữ liệu và quy tắc dùng chung | [`39ee990`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/39ee9905f1f1adce57b50faab4be69aa1ba232b1) | Cả nhóm | 07/12/2026 | Các chủ module dùng commit nguồn trong mục 3 khi đối chiếu SQL và hợp đồng API. |
| Từ điển dữ liệu SQL Giai đoạn 1 | [`32113e3`](https://github.com/huytran31241023748-code/Memoria-Lab/commit/32113e33b1b628e464dd89cda3e7ca473b239c59), [tệp từ điển](../database/tu-dien-du-lieu.md) | Quang, Yến và các chủ module | 08/12/2026 | Tài liệu đầu vào cho các script theo module. Kết quả chạy schema và seed được ghi riêng sau khi thử trên CSDL kiểm tra. |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
