# Đề xuất sản phẩm cá nhân hóa (Personalized Product Recommendation)

Phụ trách: Vũ Trọng Huy (Vũ Huy), GĐ6, theo yêu cầu bổ sung của giảng viên. Ngày: 18/12/2026.

Khối gợi ý ở Trang chủ đổi tiêu đề theo ngữ cảnh, chẳng hạn **Gợi ý tiếp theo dành cho bạn** sau khi có lịch sử mua. Khối này dùng lịch sử tìm kiếm, lượt xem, giỏ hàng, yêu thích và **đơn đã thanh toán** của chính khách để chấm điểm từng sản phẩm, rồi hiển thị kèm lý do. Khách mới nhận sản phẩm bán chạy. Đây là thuật toán chấm điểm theo quy tắc, không phải AI.

| Tài liệu | Nội dung |
| --- | --- |
| [research-and-design.md](research-and-design.md) | Nghiên cứu, lựa chọn kiến trúc, nguồn tham khảo. |
| [database-design.md](database-design.md) | Bảng tận dụng, thuộc tính SP1–SP8, bảng `recommendation_events`, migration/verify/rollback. |
| [algorithm.md](algorithm.md) | Hồ sơ, 5 thành phần điểm, lọc, dự phòng, lý do. |
| [api-documentation.md](api-documentation.md) | `GET /api/recommendations`, `POST /api/recommendations/events`, cookie, mã lỗi, frontend. |
| [testing-report.md](testing-report.md) | Kết quả kiểm thử thật. |
| [setup-guide.md](setup-guide.md) | Cài DB local, chạy, kiểm thử, áp dụng DB chung. |

## Tệp mới

- **Backend:**
  - `backend/src/routes/recommendations.routes.js`, `controllers/recommendations.controller.js`, `models/recommendations.model.js`, `validators/recommendations.validator.js`, `middlewares/optional-auth.middleware.js`.
  - `services/recommendations.service.js` (điểm nối).
  - `services/recommendations/{recommendation,event,profile,recommendation-score}.service.js`, `text.js`.
  - `utils/recommendations/visitor-cookie.js`.
- **Database:** `backend/database/migrations/031-recommendation-events{,-verify,-rollback,-fixture.local}.sql`.
- **Frontend:** `js/recommendation/recommendation-{api,ui,tracking}.js`, `css/home-recommendation.css`.
- **Test:** `backend/tests/recommendation-{scoring,service,frontend}.test.js`, `recommendation-sql.integration.js`.

## Điểm tích hợp ban đầu của PR #100

Bảng ghi các điểm nối của lần bàn giao đầu tiên. Bản hiện hành đã chỉnh bố cục khối gợi ý và FAQ sau PR #111. Xem [hồ sơ kiểm thử giao diện](../kiem-thu/home-recommendations-faq-titles.md).

| Tệp | Thay đổi |
| --- | --- |
| `index.html` | Thêm 1 `<link css/home-recommendation.css>`, 3 script `defer` sau `render-products.js`, và section `#home-recommendation` (giữa chú thích `VU HUY`) trước khối "Sản phẩm nổi bật". Hero, danh mục, nổi bật, header, footer giữ nguyên. |
| `products.html` | Thêm 1 script `recommendation-tracking.js` sau `product-filters.js`. |
| `product-detail.html` | Thêm 1 script `recommendation-tracking.js` sau `product-detail.js`. |
| `backend/src/routes/index.js` | Thêm 1 dòng `router.use('/recommendations', …)`. |
| `backend/package.json` | Thêm script `test:reco-sql`. |
| `backend/tests/frontend.test.js` | Loại khối đề xuất trước khi băm DOM nền của `index.html`, giống cách các khối đã duyệt khác được xử lý. |
| `docs/architecture/*.json`, `docs/api/README.md`, `backend/database/migrations/README.md`, `CHANGELOG.md` | Đăng ký tệp, thứ tự nạp script, liên kết tài liệu. |

PR #100 tái sử dụng phiên và đọc dữ liệu giỏ, yêu thích, đơn hàng, sản phẩm. Các luồng xác thực và checkout có đặc tả riêng. `product_views` được kiểm tra giữ cấu trúc sau migration `031`.
