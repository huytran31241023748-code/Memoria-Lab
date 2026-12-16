# Hướng dẫn dành cho AI Agent — Memoria Lab

Memoria Lab là website thương mại điện tử sản phẩm lưu niệm cá nhân hóa. Thành viên phụ trách kiểm tra và chịu trách nhiệm đối với đầu ra có AI hỗ trợ.

## Đọc theo nhiệm vụ

- [Yêu cầu hiện hành](REQUIREMENTS.md), [luồng nghiệp vụ](docs/business-workflow.md) và [Change Log](CHANGELOG.md) ghi phạm vi, quy tắc và lịch sử thay đổi.
- [README](README.md) là điểm bắt đầu. Xem [bản đồ file](docs/architecture/file-map.md), [API](docs/api/README.md) và [hồ sơ bàn giao](docs/ban-giao/README.md) khi sửa một module.
- [CONTRIBUTING](CONTRIBUTING.md) và [quy ước nhóm](docs/QUY_UOC_DU_AN.md) quy định cách làm việc. [Hướng dẫn AI Development Skills](ai-development-skills/README.md) giải thích cách dùng skill theo công cụ. Chọn skill phù hợp với đầu việc.

## Thực hiện và kiểm chứng

1. Đọc yêu cầu, mã và dữ liệu liên quan. Đối chiếu hợp đồng API và các bên gọi trước khi sửa. Hỏi người phụ trách nếu thiếu căn cứ cho quyết định mới về nghiệp vụ hoặc phạm vi.
2. Giữ thay đổi trong phạm vi được giao. Tái sử dụng quy tắc chung. Thay đổi API hoặc SQL cần nêu phụ thuộc, thứ tự áp dụng và phần cần kiểm thử lại.
3. Chạy kiểm tra phù hợp và ghi rõ môi trường, kết quả, lỗi còn tồn tại. Lưu hồ sơ tại [docs/kiem-thu](docs/kiem-thu/). Chỉ thao tác GitHub, triển khai hoặc chạy SQL trên môi trường chung khi nhiệm vụ hiện tại đã cấp quyền.
4. Ghi thay đổi lớn sau khi chốt phạm vi vào Change Log, kèm tác động. Khai báo phần AI hỗ trợ theo [AI Usage Log](AI_USAGE_LOG.md).

## Dữ liệu và quyền truy cập

- Backend kiểm tra xác thực, vai trò và quyền sở hữu, tính lại giá, voucher, phí giao hàng và đối chiếu kết quả VNPay Sandbox. Giữ phiên bản thiết kế gắn với đơn độc lập với bản nháp và giỏ.
- Kiểm tra loại tệp thực và giới hạn tải lên. Ảnh nguồn, thiết kế và thành phẩm có quyền riêng. QR chỉ mở nội dung được chia sẻ. Camera cần quyền của khách và dừng khi rời luồng sử dụng.
- Bảo vệ secret và dữ liệu cá nhân. Dùng cấu hình môi trường, dữ liệu thử và tài nguyên có quyền sử dụng. Giữ lớp kiểm tra chữ ký, xác thực và phân quyền khi sửa lỗi.
- Thử migration trên SQL Server riêng, kiểm tra đích kết nối trước khi chạy và bàn giao theo [sổ migration](backend/database/migrations/README.md). SQL và kho tệp có cơ chế hoàn tác riêng.

## Ví dụ prompt và yêu cầu đã khai báo

Các prompt đại diện dưới đây minh họa cách giao việc cho AI Agent trong dự án. Prompt 1–4 được biên soạn từ bản khai báo của thành viên để trình bày đủ ngữ cảnh, việc cần làm và đầu ra. Prompt 5 được chép từ bản khai báo có lưu lời nhắc gốc. Đây là ví dụ để đối chiếu trong phụ lục.

### Prompt 1. Hoàn thiện luồng Sáng tạo

> Hãy đọc mã hiện có của luồng Sáng tạo. Hoàn thiện bốn bước chọn sản phẩm, chụp ảnh bằng Photobooth, chỉnh thiết kế trong Studio và xem trước khi in cho SP1, SP2, SP3 và SP5. Đồng bộ lối vào Sáng tạo ở menu và chân trang. Kiểm tra bố cục trên điện thoại, máy tính bảng và máy tính. Khi bàn giao, liệt kê tệp đã sửa và ghi rõ ca nào chạy trên trình duyệt, ca nào dùng dữ liệu giả lập và phần nào chưa nối backend.

Căn cứ biên soạn từ [Nhật ký của Vương Thị Anh](docs/ai-usage/vuong-thi-anh/gd3-studio_photobooth.md).

### Prompt 2. Nối ba thao tác sau mua trong chi tiết đơn

> Hãy rà trang chi tiết đơn hàng phía khách và các điểm nối đã có. Nối ba thao tác tiếp tục thanh toán, xem hoặc tải thành phẩm, và mở hoặc quản lý trang kỷ niệm của dòng SP7. Giữ phần yêu cầu hủy đơn ngoài phạm vi đầu việc này vì đã được giao riêng. Bổ sung ca kiểm tra giao diện với dữ liệu giả lập và báo riêng các ca cần VNPay Sandbox, R2 hoặc Azure để xác minh.

Căn cứ biên soạn từ [Nhật ký của Nguyễn Ngọc Thuý Quyên](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-noi-luong-don-hang.md).

### Prompt 3. Đối chiếu ERD với baseline SQL

> Hãy đọc tài liệu kiến trúc của Yến, create-tables.sql, verify-schema.sql và tệp ERD hiện có. Lấy baseline SQL làm căn cứ để đối chiếu bảng, cột, khóa chính, khóa ngoại và ràng buộc duy nhất. Cập nhật sơ đồ draw.io, giữ bản nháp gốc và lập danh sách sai khác cần nhóm xem lại. Giữ nguyên SQL và API. Báo kết quả kiểm tra cấu trúc XML và đối chiếu lược đồ trước khi bàn giao.

Căn cứ biên soạn từ [Nhật ký của Trần Lâm Huy](docs/ai-usage/tran-lam-huy/gd2-database-erd.md).

### Prompt 4. Kiểm thử dữ liệu tài nguyên Studio

> Hãy đối chiếu manifest tài nguyên Studio với migration 012 và cấu hình template. Kiểm tra SP6 v2 có ba vùng ảnh, SP6 v1 còn trong lịch sử và SP8 có đủ hai liên kết thành phần. Bổ sung hoặc cập nhật trình kiểm tra manifest, truy vấn SQL chỉ đọc và ca kiểm thử liên quan. Giữ nguyên engine Studio và dữ liệu dùng chung. Khi báo kết quả, phân biệt kiểm tra tệp với kiểm tra SQL trên cơ sở dữ liệu riêng.

Căn cứ biên soạn từ [Nhật ký của Lâm Phú Cường](docs/ai-usage/lam-phu-cuong/gd3-studio-asset-verify.md).

### Prompt 5. Tạo ảnh trang trí cho trang kỷ niệm

Prompt gốc đã khai báo cho ảnh winter-sprig.webp trong nhật ký của Trần Lâm Huy. [Bản ghi gốc](docs/ai-usage/tran-lam-huy/gd3-trang-tao-ky-niem.md)

> Transparent cutout botanical stationery decoration for the edge of a white love letter on a deep cranberry Christmas website. Create a single delicate evergreen and holly botanical embellishment, minimalist long curving silhouette, a few frosted forest-green slender needles and dusty olive holly leaves, muted red berry cluster and very fine warm gold strands, no bow or typography. Old-fashioned hand-painted winter postcard gouache, authentic botanical detail, elegant airy shape, soft cream highlights. Landscape format, flow gently upward in an arc, transparently cut out and centered, occupy 82% of image with clean margins. No paper, no ground, no backdrop, no other ornaments, no typography or watermark.
