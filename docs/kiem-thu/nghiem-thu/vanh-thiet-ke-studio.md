# Phiếu nghiệm thu — Vanh

**Loại: Cả hai. DL: 13/12. Trạng thái: Chưa thực hiện.**
Dùng bản ứng viên Huy giao 12/12; nếu thay bản phải ghi lại commit và kiểm tra ảnh hưởng.
Phần kiểm tra theo [giai đoạn 6](../../ke-hoach/giai-doan-6.md); nội dung báo cáo theo [bảng mục lục](../../bao-cao/phan-cong-muc-luc.csv).

| Phiên bản/URL | Thiết bị/trình duyệt | Ca đã chạy | Kết quả thực tế | Bằng chứng | Lỗi/giới hạn | Người nhận |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa kiểm tra | | | | | | Huy, Quang và chủ module liên quan |

Không đánh dấu đạt trước khi thử. Bằng chứng và phiếu là đầu vào để viết báo cáo, không thay nội dung Chương 4/5.

## Kiểm tra tích hợp PR #109 ngày 20/12/2026

- Trước khi sửa, kiểm thử so sánh HTML báo sai khác ở `studio-select.html` sau khi bổ sung chú thích. Sau khi bỏ qua chú thích DOM trên bốn trang Sáng tạo, cả 10 trang đạt đối chiếu với các giá trị chuẩn đã lưu.
- Khi mô phỏng thay đổi tiêu đề `studio-select.html`, kiểm thử vẫn báo lỗi đúng trang. Bản sửa chỉ thay cách kiểm thử, không đổi chức năng hay cần cấu hình triển khai.
- Trên Node.js 24, toàn bộ bộ kiểm thử đạt 1.047 ca, bỏ qua 3 ca cần môi trường riêng và không có lỗi. `npm run check` đạt.
