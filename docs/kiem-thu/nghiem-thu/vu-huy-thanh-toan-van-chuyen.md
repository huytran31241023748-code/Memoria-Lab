# Phiếu nghiệm thu — Vũ Huy

**Loại: Cả hai. DL: 13/12. Trạng thái: Chưa thực hiện.**
Dùng bản ứng viên Huy giao 12/12; nếu thay bản phải ghi lại commit và kiểm tra ảnh hưởng.
Phần kiểm tra theo [giai đoạn 6](../../ke-hoach/giai-doan-6.md); nội dung báo cáo theo [bảng mục lục](../../bao-cao/phan-cong-muc-luc.csv).

| Phiên bản/URL | Thiết bị/trình duyệt | Ca đã chạy | Kết quả thực tế | Bằng chứng | Lỗi/giới hạn | Người nhận |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa kiểm tra | | | | | | Huy, Quang và chủ module liên quan |

Không đánh dấu đạt trước khi thử. Bằng chứng và phiếu là đầu vào để viết báo cáo, không thay nội dung Chương 4/5.

## Ghi chú tiến độ trước nghiệm thu (10/12, Shipping)

Phạm vi hiện tại của Vũ Huy: Shipping (phí giao hàng, theo dõi vận chuyển). Chưa phải kết quả nghiệm thu; bảng trên vẫn "Chưa kiểm tra".

| Loại kiểm thử | Kết quả thực tế |
| --- | --- |
| Unit test bằng mock (`npm test`) | Ghép với `main` 9dd5985: toàn repo 200 test, 199 đạt, 1 bỏ qua (test SQL thật của module upload, không thuộc Shipping), 0 lỗi; riêng Shipping 42/42 đạt (báo phí 31, tracking 11); không kết nối CSDL |
| SQL Server local | Chưa chạy baseline trên DB local |
| Azure SQL | Chưa kiểm thử Shipping |
| Backend trên Render | Chưa kiểm thử Shipping |
| Tích hợp checkout (Quyên) và Admin (Cường) | Chưa hoàn thành; biểu phí `demo-v1` còn `draft` nên tạo đơn sẽ báo 409 |
| Ngưỡng miễn phí theo vùng | Đề xuất, chờ leader duyệt; unit test chỉ dùng số liệu giả lập |
