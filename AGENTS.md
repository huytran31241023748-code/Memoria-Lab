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
