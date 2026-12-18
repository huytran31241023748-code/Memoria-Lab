# Khai báo sử dụng AI — GĐ6: Đề xuất sản phẩm cá nhân hóa · Backend và thuật toán

- **Thành viên:** Vũ Trọng Huy (Vũ Huy)
- **Ngày thực hiện:** 18/12/2026
- **Công cụ AI:** Claude Code (mô hình Claude Opus 5.5) trong ứng dụng Claude Desktop, làm việc trên repo local `D:\PTUD\Memoria-Lab`. Có dùng agent con đọc web cho phần tham khảo.
- **Bàn giao:** nhánh local `feature/vu-huy-faq-redesign` (từ `main` `09f353b`), nối tiếp phần FAQ chưa commit. Chưa commit, chưa push, chưa tạo PR. Thành viên tự kiểm tra rồi quyết định commit.
- **Tài liệu kỹ thuật:** [docs/recommendation](../../recommendation/README.md)

## Yêu cầu đầu vào

- **Sự kiện:** `POST /api/recommendations/events` (`eventType`, `searchTerm`, `productId`) có validate, rate limit, câu lệnh tham số hóa. Không nhận `user_id`/`visitor_hash` từ client.
- **Danh tính:** dùng session có sẵn; chỉ `customer` được cá nhân hóa. Cookie khách `memoria_visitor_dev`/`__Host-memoria_visitor` 90 ngày, `randomBytes`, chỉ lưu SHA-256. Không sửa auth middleware, Cart hay Wishlist.
- **Thuật toán:** Hybrid 30/25/25/10/10 (tìm kiếm, xem, mua, tương đồng, quan hệ), có time decay; ưu tiên sản phẩm bổ trợ; "mua cùng" cần tối thiểu 3 đơn/khách độc lập; lý do thật; không mapping sản phẩm cố định; không tự nhận là AI.
- **API:** `GET /api/recommendations` có limit, timeout, fallback; không trả sản phẩm ngừng bán.

## Phần AI hỗ trợ

- **Đọc code:** `auth.middleware`, `session-cookie`, `auth-origin.middleware`, `catalog.service`/`product.model` của Kim Anh, `cart`/`wishlist` (chỉ để biết sự kiện phát ra), `routes/index.js`.
- **Cấu trúc module:**
  - `services/recommendations/`: `recommendation`, `event`, `profile`, `recommendation-score`, `text`.
  - `utils/recommendations/visitor-cookie.js`.
  - Model, validator, controller, route, và `optional-auth.middleware.js` (dùng lại `requireAuth`, không sửa).
- **Thuật toán:**
  - Vector đặc trưng (danh mục, QR, layout, số ảnh, mức giá, phong cách/chất liệu/kích thước) và cosine.
  - 5 thành phần điểm, bán rã theo thời gian, hạ điểm sản phẩm đã mua (×0.35), đa dạng danh mục, dự phòng bán chạy.
  - Từ điển ý định tìm kiếm ánh xạ tới từ ngữ/đặc trưng chứ không tới mã sản phẩm.
  - Hồ sơ gộp `product_views`, `cart_items`, `wishlist_items` (chỉ đọc).
- **Hiệu chỉnh sau test:**
  - Ngưỡng khớp 50%.
  - Ưu tiên nhãn ý định khi bằng điểm (trường hợp "mã QR").
  - Đưa phong cách/chất liệu vào nội dung tìm kiếm ("khung gỗ" trước đó không khớp "Gỗ MDF").
  - Giới hạn truy vấn 4 giây.

## Tệp đã tạo hoặc sửa

- **Tạo:**
  - `backend/src/routes/recommendations.routes.js`, `controllers/recommendations.controller.js`, `models/recommendations.model.js`, `validators/recommendations.validator.js`, `middlewares/optional-auth.middleware.js`.
  - `services/recommendations.service.js`, `services/recommendations/*.js`, `utils/recommendations/visitor-cookie.js`.
  - `backend/tests/recommendation-{scoring,service}.test.js`, `recommendation-sql.integration.js`.
  - `docs/recommendation/{algorithm,api-documentation}.md`.
- **Sửa (chỉ thêm):** `backend/src/routes/index.js` (1 dòng), `backend/package.json` (script `test:reco-sql`), `docs/architecture/backend-files.json`, `docs/api/README.md`.

## Kết quả kiểm thử (chạy thật trong phiên)

| Kiểm tra | Kết quả |
| --- | --- |
| Chấm điểm (dữ liệu SP1–SP8 thật) | 10/10 đạt |
| Service + HTTP | 9/9 đạt |
| SQL thật (`test:reco-sql`) | 6/6 đạt: TC02–TC05, hai tài khoản khác kết quả, máy dùng chung, sản phẩm bị ẩn, ngưỡng mua cùng |
| Smoke HTTP server 3210 | Khách mới → `new`. Tìm "mã QR" + xem SP3 → `interest`, SP7 với lý do QR. `khach.a` → cá nhân hóa. `khach.b` (đơn chưa thanh toán/hủy/hoàn tiền) → `new`. Xem trùng `recorded:false`. Sản phẩm 999 `false`. Loại lạ 400. Origin lạ 403. Phiên giả → khách. |
| `npm test` toàn dự án | 1003 test: 999 đạt, 3 bỏ qua, 1 lỗi có sẵn ("Dashboard chọn cả tám KPI…" của module Admin Dashboard; cũng lỗi trên bản clone chưa sửa) |

## Phần thành viên trực tiếp kiểm tra

_(Vũ Huy tự ghi sau khi đọc diff và thử lại: luồng đã kiểm tra, phần chỉnh sửa thêm, quyết định commit. AI không điền thay phần này.)_

## Hạn chế

- Rate limit nằm trong bộ nhớ tiến trình, chỉ đúng khi chạy một máy chủ.
- Trọng số là điểm khởi đầu trên dữ liệu thử nhỏ.
- Cookie `__Host-` mới kiểm bằng unit test, chưa chạy trên HTTPS thật.

## Nguồn tham khảo

Google for Developers (candidate generation, content-based filtering), OWASP Session Management, OWASP API4:2023, MDN Set-Cookie, Adobe Commerce Product Recommendations. Amazon Science item-to-item không đọc được (HTTP 202 rỗng). URL trong [research-and-design.md](../../recommendation/research-and-design.md).
