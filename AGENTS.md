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

Các ví dụ dưới đây ghi lại đầu việc đã thực hiện. Nhãn “Yêu cầu ghi trong nhật ký” được dùng cho bản khai báo chỉ tóm tắt yêu cầu. “Prompt gốc” dùng cho đoạn có lưu lời nhắc cụ thể.

### Hoàn thiện luồng Sáng tạo

Yêu cầu ghi trong nhật ký của Vương Thị Anh. [Bản ghi gốc](docs/ai-usage/vuong-thi-anh/gd3-studio_photobooth.md)

> Hoàn thiện trải nghiệm 4 bước Sáng tạo (`Chọn sản phẩm → Chụp ảnh Photobooth → Chỉnh sửa Studio → Xem trước khi in`) cho SP1, SP2, SP3, SP5 theo scope nhóm; đồng bộ menu/footer `Sáng tạo` trên các trang chính; tối ưu responsive Mobile/Tablet/Laptop.

### Nối chức năng sau mua

Yêu cầu ghi trong nhật ký của Nguyễn Ngọc Thuý Quyên. [Bản ghi gốc](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-noi-luong-don-hang.md)

> nối ba thao tác trong chi tiết đơn hàng gồm tiếp tục thanh toán, xem và tải thành phẩm, mở và quản lý trang kỷ niệm SP7.

### Đối chiếu ERD với SQL

Yêu cầu ghi trong nhật ký của Trần Lâm Huy. [Bản ghi gốc](docs/ai-usage/tran-lam-huy/gd2-database-erd.md)

> đọc tài liệu kiến trúc/CSDL Yến cung cấp, báo chỗ không khớp, hoàn thiện ERD dựa trên SQL hiện hành; không áp dụng các đề xuất lệch và không tự merge.

### Kiểm tra tài nguyên Studio

Yêu cầu ghi trong nhật ký của Lâm Phú Cường. [Bản ghi gốc](docs/ai-usage/lam-phu-cuong/gd3-studio-asset-verify.md)

> đồng bộ tài nguyên Studio và xác minh cấu hình file/SQL; không sửa engine Studio, không seed 29 asset vào database dùng chung.

### Tạo ảnh trang trí cho trang kỷ niệm

Prompt gốc đã khai báo cho ảnh winter-sprig.webp trong nhật ký của Trần Lâm Huy. [Bản ghi gốc](docs/ai-usage/tran-lam-huy/gd3-trang-tao-ky-niem.md)

> Transparent cutout botanical stationery decoration for the edge of a white love letter on a deep cranberry Christmas website. Create a single delicate evergreen and holly botanical embellishment, minimalist long curving silhouette, a few frosted forest-green slender needles and dusty olive holly leaves, muted red berry cluster and very fine warm gold strands, no bow or typography. Old-fashioned hand-painted winter postcard gouache, authentic botanical detail, elegant airy shape, soft cream highlights. Landscape format, flow gently upward in an arc, transparently cut out and centered, occupy 82% of image with clean margins. No paper, no ground, no backdrop, no other ornaments, no typography or watermark.
