# Phiếu nghiệm thu — Kim Anh

**Loại: Cả hai. DL: 13/12. Trạng thái: Chưa thực hiện.**
Dùng bản ứng viên Huy giao 12/12; nếu thay bản phải ghi lại commit và kiểm tra ảnh hưởng.
Phần kiểm tra theo [giai đoạn 6](../../ke-hoach/giai-doan-6.md); nội dung báo cáo theo [bảng mục lục](../../bao-cao/phan-cong-muc-luc.csv).

| Phiên bản/URL | Thiết bị/trình duyệt | Ca đã chạy | Kết quả thực tế | Bằng chứng | Lỗi/giới hạn | Người nhận |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa kiểm tra | | | | | | Huy, Quang và chủ module liên quan |

Không đánh dấu đạt trước khi thử. Bằng chứng và phiếu là đầu vào để viết báo cáo, không thay nội dung Chương 4/5.


## Cập nhật phạm vi PR #45 — 11/12/2026

PR #45 được điều chỉnh theo phân công mới: Kim Anh phụ trách danh sách/chi tiết 8 sản phẩm và upload từ trang sản phẩm; Photobooth thuộc Vanh.

### Kiểm tra tự động

GitHub Actions: https://github.com/huytran31241023748-code/Memoria-Lab/actions/runs/48776025162

- `npm ci`: thành công.
- `npm run check`: thành công.
- `npm test`: 380 test; 375 passed, 0 failed, 3 skipped, 2 todo.
- Có test adapter upload source hai pha: tạo lượt upload pending, PUT signed URL, complete; từ chối file sai định dạng/quá 10 MB; không chấp nhận metadata chưa ở trạng thái ready.

### Phân loại kết quả

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Tìm kiếm/lọc/sắp xếp danh sách | Có kiểm thử tự động hiện hữu | Chưa thay hợp đồng API danh sách |
| Trạng thái tải/rỗng/lỗi/thử lại | Có trong giao diện và kiểm thử hiện hữu | Cần kiểm tra trực quan trên bản tích hợp |
| Chi tiết 8 sản phẩm | Có kiểm thử tự động hiện hữu | Dữ liệu chi tiết lấy từ API chung |
| Gallery/lightbox/options/phụ thu | Có kiểm thử tự động hiện hữu | Giá hiển thị theo option data; server vẫn phải tính lại |
| Upload hai pha | Có test adapter với mock | Chưa xác nhận upload R2 thật trong môi trường production |
| Upload thất bại/401 | Có xử lý giao diện | File giữ trong tab đang mở; đóng tab/đổi thiết bị không bảo đảm khôi phục |
| SP7 QR | Có hướng dẫn giữ vùng QR cố định | Không tạo trang kỷ niệm trước checkout |
| SP8 | Hai nhóm upload giữ trong cùng cấu hình sản phẩm | Chưa có kiểm thử tích hợp cart line combo đầu-cuối |
| Wishlist/Review | Có mount point | Chờ Quang gắn module |
| SP1/2/3/5 → Studio | Chưa tích hợp | Chờ Vanh chốt hợp đồng file/order/product/options/cart context và chế độ chỉnh sửa ảnh upload |
| SP4/6 bố cục/căn-cắt | Chưa tích hợp | Chờ Vanh cung cấp công cụ/bố cục thực; không hiển thị tính năng giả |
| SP4/6/7/8 → giỏ/checkout | Chưa tích hợp | Chờ Quyên nhận file/design/component state vào đúng dòng giỏ và xác định điều kiện đủ thanh toán |

### Kiểm tra giao diện thủ công

Chưa có phiên kiểm tra trực quan bằng trình duyệt ở 390 px, 768 px và 1366 px trong môi trường hiện tại. CSS có breakpoint cho mobile/tablet/desktop, nhưng không thay thế kiểm thử trực quan. Cần nghiệm thu trên bản tích hợp theo Figma trước khi ghi “Đạt”.

### Điểm cần nhóm xác nhận

1. Vanh: hợp đồng nhận ảnh upload vào Studio; chế độ mở thiết kế theo sản phẩm và ảnh đã upload; danh mục layout/crop thật cho SP4/SP6 và luồng ảnh SP7/SP8.
2. Yến: R2 credentials, môi trường thật và cách xử lý lượt upload pending khi PUT/complete thất bại.
3. Quang: tích hợp Wishlist/Review tại `data-wishlist-mount` và `data-review-mount`.
4. Quyên: giữ/cập nhật đúng `cart_item_id`, trạng thái thiếu ảnh/chưa hoàn thiện và điều kiện checkout; combo SP8 là một dòng với hai thành phần.

Không ghi nhận luồng end-to-end hoàn tất cho tới khi các phụ thuộc trên được tích hợp và kiểm tra thật.
