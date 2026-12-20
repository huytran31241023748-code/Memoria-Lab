# Nối luồng tải ảnh SP1–SP8 từ trang sản phẩm

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 3.
- **Công cụ AI được ghi nhận:** Gemini và Codex.

## 2. Nối luồng tải ảnh SP1–SP8 từ trang chi tiết sản phẩm — 2026-12-12

- **Mục đích và việc AI hỗ trợ:** nối `source=product-detail` vào giao diện Studio/preview mà vẫn giữ luồng thiết kế tự do riêng. Gemini hỗ trợ đối chiếu scope và lập prompt kiểm thử; Codex hỗ trợ cập nhật giao diện, cách bố trí ảnh và luồng giỏ hàng.
- **Phần việc cụ thể:** hỗ trợ tải/xóa/đổi chỗ ảnh trong từng ô, giữ ảnh phủ kín vùng cắt; thêm bố cục SP6, vùng QR minh họa cố định của SP7 và combo hai phần SP8; ẩn công cụ thiết kế tự do trong luồng tải ảnh; xử lý fallback giỏ hàng cục bộ.
- **Tự kiểm tra và trách nhiệm:** tôi chạy `npm.cmd run check`, `npm.cmd test` và `git diff --check`; kiểm tra luồng trên trình duyệt local tại `localhost:3000` và `localhost:5500` cho SP1–SP8. Tôi ghi rõ rằng QR thật chỉ được ghép sau khi có dữ liệu đơn hàng và static server vẫn cần fallback `localStorage`.
- **Bằng chứng:** các thay đổi và cập nhật log được ghi nhận trong `d0d25e6` cùng các commit mã nguồn trước đó trong nhánh Studio. Hồ sơ commit ghi các lệnh kiểm tra đạt nhưng không ghi số tổng test ở lượt này; không suy ra thêm số liệu.
