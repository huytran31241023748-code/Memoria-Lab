# Quy ước dự án cuối kỳ

Phạm vi và quy tắc nghiệp vụ nằm tại [REQUIREMENTS.md](../REQUIREMENTS.md). Xem [hướng dẫn triển khai](trien-khai/vercel.md) cho môi trường hiện hành và [Change Log](../CHANGELOG.md) cho các quyết định đã thay đổi.

## Phối hợp và dữ liệu dùng chung

- Chủ module chịu trách nhiệm về mã, hợp đồng API, script SQL và ca kiểm tra. Người viết báo cáo tổng hợp kết quả cùng chủ module. Xem [kế hoạch](../PROJECT_PLAN.md) và [bàn giao](ban-giao/README.md) để tra người và đầu ra theo giai đoạn.
- Huy quản lý cấu trúc, thứ tự cập nhật và Azure SQL dùng chung. Yến phụ trách lớp kết nối SQL, lưu trữ tệp và email dùng chung. Chủ module kiểm tra thay đổi trên môi trường riêng trước khi bàn giao theo [sổ migration](../backend/database/migrations/README.md).
- Thống nhất tên trường, kiểu, điều kiện quyền và trạng thái tại [tài liệu API](api/README.md). Khi đổi hợp đồng, cập nhật bên gọi và kiểm thử tích hợp.
- Dùng một quy tắc tính tiền ở backend. Giữ giá, địa chỉ và phiên bản thiết kế theo đơn. Tách trạng thái đơn, thanh toán và vận chuyển.

## Nộp và xác minh

- Áp dụng [quy trình nhánh và PR](branch-workflow.md). Nêu phần ảnh hưởng, đầu vào và kết quả kiểm tra khi bàn giao.
- Ghi đúng phiên bản và môi trường của từng kết quả. Lưu ca thử và minh chứng tại [hồ sơ kiểm thử](kiem-thu/). Giữ cấu hình thực và dữ liệu nhạy cảm ngoài repo.
- Ghi thay đổi lớn sau khi chốt phạm vi vào [Change Log](../CHANGELOG.md), kèm tác động. Khai báo hỗ trợ AI tại [AI Usage Log](../AI_USAGE_LOG.md).
