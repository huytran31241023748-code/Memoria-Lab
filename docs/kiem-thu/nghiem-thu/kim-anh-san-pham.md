# Phiếu nghiệm thu — Kim Anh

**Loại: Cả hai. DL: 13/12. Trạng thái: Chưa nghiệm thu thủ công.**
Dùng bản ứng viên Huy giao 12/12; nếu thay bản phải ghi lại commit và kiểm tra ảnh hưởng.
Phần kiểm tra theo [giai đoạn 6](../../ke-hoach/giai-doan-6.md); nội dung báo cáo theo [bảng mục lục](../../bao-cao/phan-cong-muc-luc.csv).

| Phiên bản/URL | Thiết bị/trình duyệt | Ca đã chạy | Kết quả thực tế | Bằng chứng | Lỗi/giới hạn | Người nhận |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa kiểm tra | | | | | | Huy, Quang và chủ module liên quan |

Không đánh dấu đạt trước khi thử. Bằng chứng và phiếu là đầu vào để viết báo cáo, không thay nội dung Chương 4/5.


## Cập nhật phạm vi PR #45 — 11/12/2026

PR #45 được điều chỉnh theo phân công mới: Kim Anh phụ trách danh sách/chi tiết 8 sản phẩm và upload từ trang sản phẩm; Photobooth thuộc Vanh.

### Kiểm tra tự động

GitHub Actions: https://github.com/huytran31241023748-code/Memoria-Lab/actions/runs/48782751677

- `npm ci`: thành công.
- `npm run check`: thành công.
- `npm test`: 399 test; 394 passed, 0 failed, 3 skipped, 2 todo.
- Có test adapter upload source hai pha: tạo lượt upload pending, PUT signed URL, complete; từ chối file sai định dạng/quá 10 MB; không chấp nhận metadata chưa ở trạng thái ready.

### Phân loại kết quả

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Tìm kiếm/lọc/sắp xếp danh sách | Có kiểm thử tự động hiện hữu | API danh sách và trạng thái tải/rỗng/lỗi/thử lại |
| Chi tiết 8 sản phẩm | Có kiểm thử tự động hiện hữu | Dữ liệu chi tiết lấy từ API chung |
| Gallery/lightbox/options/phụ thu | Có kiểm thử tự động hiện hữu | Giá hiển thị theo option data; server vẫn phải tính lại |
| Upload hai pha | Có test adapter với mock | Tạo lượt upload pending → PUT signed URL → complete; chỉ nhận file ready |
| Thay/gỡ ảnh, retry, số ảnh thiếu | Có code và kiểm thử | File lỗi/401 không được coi là đã hoàn tất |
| SP1/2/3/5 → Studio | Đã nối code và có test handoff | Chuyển file_id theo thứ tự; tạo/khôi phục đúng dòng giỏ; Studio nạp vào slot và PATCH lại đúng cart_item_id sau khi hoàn thiện |
| SP4/6 | Có upload, giới hạn ảnh và lưu vào dòng giỏ chờ | 1–4 và 4–8 ảnh; chưa có công cụ bố cục/căn-cắt/xuất do chờ Vanh |
| SP7 | Có upload, QR placeholder cố định và lưu dòng chờ | Không tạo trang kỷ niệm trước checkout; QR thật theo luồng đơn hàng; chưa có công cụ bố cục/căn-cắt |
| SP8 | Hai nhóm ảnh được lưu cùng một combo cart line | Không tách sản phẩm; chưa có hai thiết kế thành phần và công cụ bố cục/xuất |
| Giỏ khách/đăng nhập | Có code và kiểm thử | Hiện trạng thiếu ảnh; merge vào tài khoản; dòng bị từ chối vẫn giữ ở trình duyệt; khôi phục ảnh đã lưu trong cùng phiên |
| Review API | Đã triển khai và có unit tests | GET review visible + tổng điểm; POST chỉ khách sở hữu order item của đơn completed; unique user/order item; Admin lọc danh sách và ẩn/hiện |
| Wishlist/Review UI | Có mount point | Chờ Quang gắn giao diện và kết nối module |
| R2 thật | Chưa xác nhận | CI dùng mock; cần Yến cấp môi trường/credentials để kiểm tra thật |
### Kiểm tra giao diện thủ công

Chưa có phiên kiểm tra trực quan bằng trình duyệt ở 390 px, 768 px và 1366 px trong môi trường hiện tại. Vercel đã chạm giới hạn deployment miễn phí trong ngày nên commit mới nhất chưa có preview riêng. CSS có breakpoint cho mobile/tablet/desktop, nhưng không thay thế kiểm thử trực quan. Cần nghiệm thu trên bản tích hợp theo Figma trước khi ghi “Đạt”.

### Điểm cần nhóm xác nhận

1. Vanh: xác nhận hợp đồng Studio vừa nối; bàn giao công cụ/bố cục/căn-cắt/xuất cho SP4/6/7/8 và quy trình lưu hai thiết kế thành phần SP8.
2. Yến: xác nhận R2 thật, credentials và xử lý lượt upload pending khi PUT/complete thất bại.
3. Quang: tích hợp Wishlist/Review UI tại `data-wishlist-mount` và `data-review-mount`; API review backend đã có code.
4. Quyên: review tích hợp guest-cart merge, trạng thái dòng thiếu ảnh, cập nhật đúng `cart_item_id` và điều kiện checkout; xác nhận SP8 một dòng với hai thành phần sau khi Vanh bàn giao thiết kế.
5. Nhóm: chạy browser thực tế ở 390/768/1366 px và kiểm thử end-to-end trên môi trường có R2.

Không ghi nhận nghiệm thu end-to-end hoàn tất cho tới khi các phụ thuộc trên được kiểm tra thật.
