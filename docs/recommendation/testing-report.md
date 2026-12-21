# Đề xuất sản phẩm — Báo cáo kiểm thử

Bộ tài liệu: [README](README.md). Ngày chạy: 18/12/2026, trên máy của Vũ Huy (Windows 11, Node 24, SQL Server 2022 Express local). Mọi kết quả dưới đây là kết quả chạy thật trong phiên, không có ca nào được báo "đạt" mà chưa chạy.

## 1. Database (DB local `MemoriaLab_Reco_Local`)

| Kiểm tra | Kết quả |
| --- | --- |
| 031 chạy lần 1 và lần 2 | OK cả hai lần (idempotent). |
| Verify | 7/7 dòng có `problem_rows = 0` (bảng, cột, FK tin cậy, CHECK tin cậy, index, không thiếu người phát sinh, `product_views` giữ nguyên). |
| Rollback, chạy lại 031, verify lại | OK, 7/7. |
| Guard bảng cũ khác cấu trúc | THROW 53102 như thiết kế. |
| CHECK/FK (test `recommendation-sql.integration.js`) | 7 câu INSERT sai đều bị từ chối. |
| Fixture local ×2 | OK cả hai lần. Fixture tự chặn DB khác và Azure. |
| Dữ liệu thử trên DB chung | Ở lượt thử ngày 18/12, Azure chỉ chạy `db:check` và truy vấn chỉ đọc. Fixture `031` dùng trên SQL Server local. |

## 2. Test tự động

| Bộ | Lệnh | Kết quả |
| --- | --- | --- |
| Chấm điểm (hàm thuần, dữ liệu SP1–SP8 thật) | `node --test backend/tests/recommendation-scoring.test.js` | 10/10 đạt |
| Service + HTTP (model giả, app Express thật) | `node --test backend/tests/recommendation-service.test.js` | 9/9 đạt |
| Giao diện + tracking (jsdom) | `node --test backend/tests/recommendation-frontend.test.js` | 7/7 đạt |
| SQL thật | `npm --workspace backend run test:reco-sql` | 6/6 đạt |
| Toàn dự án | `npm test` | 1003 test: 999 đạt, 1 lỗi, 3 bỏ qua |
| Kiểm tra cấu trúc | `npm run check` | Đạt: 664 tệp JS, 1486 liên kết, 391 tệp có trách nhiệm |
| Build | `npm run build` | Tạo `public/` 408 file |
| Khoảng trắng | `git diff --check` | Không lỗi |

Ca lỗi duy nhất của `npm test` là *"Dashboard chọn cả tám KPI, giữ lựa chọn qua lọc ngày…"* (`admin-dashboard-frontend.test.js`, module Admin Dashboard của Cường). Ca này cũng lỗi trên bản clone chưa có thay đổi nào của Huy (đã đối chiếu đầu phiên), nên không thuộc phạm vi Recommendation và không được sửa.

## 3. Kịch bản đề xuất

| Mã | Kịch bản | Cách kiểm | Kết quả |
| --- | --- | --- | --- |
| TC01 | Khách mới, không lịch sử | Unit, SQL thật, HTTP, trình duyệt | `state=new`, tiêu đề "Khám phá những món quà dành cho bạn", 4 sản phẩm bán chạy (SP1, 4, 6, 2) với lý do "Được nhiều khách chọn mua gần đây". |
| TC02 | Tìm "quà sinh nhật" | Unit, SQL thật, trình duyệt | SP5 (mô tả có "lời chúc", "chúc mừng") đứng đầu trong unit test. Trên trình duyệt: SP2, 5, 3 có lý do "Hợp với nhu cầu “quà sinh nhật” bạn đã tìm". Tìm "mã QR" → SP7 với lý do QR. |
| TC03 | Xem nhiều lần | Unit, trình duyệt | Sản phẩm đã xem đứng đầu với lý do "Bạn đã xem gần đây". Sản phẩm cùng layout được kéo lên nhờ tương đồng. Lượt xem mới thắng lượt xem cũ 40 ngày. |
| TC04 | Có đơn đã thanh toán | Unit, SQL thật (`reco.mua3` đã mua SP2 + SP6) | `state=purchase`, "Gợi ý tiếp theo dành cho bạn". SP2/SP6 không ở hai vị trí đầu. Lý do "Có thể kết hợp với … bạn đã mua". |
| TC05 | Đơn chưa thanh toán, đã hủy, đã hoàn tiền | SQL thật, HTTP (`khach.b`) | `purchases = []`, `state=new`. Bán chạy SP3 chỉ còn 1 (không cộng đơn hủy), SP2 chỉ còn 1 (không cộng đơn hoàn tiền). |
| — | Hai khách khác hành vi | Unit, SQL thật | Danh sách khác nhau (khách QR → SP7 đầu; khách "khung để bàn" → SP4/SP6 đầu; `khach.a` khác `reco.mua3`). |
| — | Không lộ lịch sử khách khác | SQL thật | Sau khi khách B đăng xuất, cùng cookie không thấy lượt xem B tạo lúc đăng nhập. Cookie khác nhận `state=new`. |
| — | Sản phẩm bị ẩn | SQL thật | Tạm `is_active=0` SP7 rồi tìm "mã QR" → SP7 không xuất hiện (đã khôi phục). |
| — | Không có dữ liệu quan hệ | Unit | `product_relations` rỗng, không cặp mua cùng → vẫn trả đủ 4 sản phẩm. |
| — | Mua cùng dưới ngưỡng | SQL thật | Chỉ cặp SP1+SP4 (đúng 3 khách) được dùng. Cặp 1 khách bị loại. |
| — | Không trùng sản phẩm | Unit, SQL thật | Đạt. |
| — | API lỗi hoặc quá thời gian | Service, jsdom | 503 trong vòng 4 giây (test dùng 30 ms). Giao diện chuyển sang danh mục dự phòng; không có danh mục thì ẩn khối. |

## 4. Backend (HTTP thật, server `localhost:3210`)

- **Sự kiện:** search, view, cart_add trả `recorded:true`. Xem trùng trả `false`. Sản phẩm 999 trả `false`. Loại `click` trả 400. Origin lạ trả 403.
- **Cookie:** `memoria_visitor_dev`, HttpOnly, SameSite=Lax, Max-Age 7776000; `document.cookie` trên trình duyệt rỗng. Trong DB, `visitor_hash` dài 32 byte.
- **Phiên:** cookie phiên giả hoặc hết hạn → 200 như khách vãng lai, không lỗi.
- **Spam** (service test): lần thứ 41 trong 60 giây trả 429 kèm `retryAfter`; sau 60 giây ghi lại được.
- **Nhận diện** (service test): Admin không bị ghi sự kiện vào tài khoản; `user_id`/`visitorHash` trong body bị bỏ qua. Thiếu Origin trả 403 (test HTTP với app Express thật).

## 5. Giao diện (trình duyệt trong ứng dụng, `localhost:3210`)

| Độ rộng | Số cột | Tràn ngang |
| --- | --- | --- |
| 1366 px | 4 | Không |
| 1024 px | 3 | Không |
| 768 px | 2 | Không |
| 390 px | 1 | Không (0 phần tử vượt mép) |

- Mỗi thẻ có ảnh, danh mục, tên, giá, lý do, "Xem chi tiết" và "Thêm vào giỏ" (dùng lại `createProductCard`).
- Khi tải có 4 khung giữ chỗ và `aria-busy`; danh sách rỗng hiện thông báo; trạng thái lỗi và dự phòng được kiểm bằng jsdom.
- Không hiển thị điểm số hay nhãn AI.
- Console chỉ có các lỗi 401 sẵn có của `/api/auth/me` và giỏ hàng khi chưa đăng nhập.

## 6. Chưa kiểm được

- **Gợi ý đầu cuối trên Azure:** đã xác nhận cấu trúc `031` sau lượt thử local, với bảy mục `problem_rows = 0`. Chưa dùng kết quả cấu trúc để kết luận toàn bộ chức năng đã nghiệm thu. [Sổ migration](../../backend/database/migrations/README.md#xác-minh-gợi-ý-và-xác-thực-trên-azure-sql).
- **Môi trường HTTPS:** cookie `__Host-memoria_visitor` mới kiểm bằng unit test, chưa chạy trên HTTPS thật.
- **`cart_add` trên trình duyệt thật với sản phẩm cần thiết kế:** đã kiểm bằng jsdom và HTTP; luồng giỏ đầy đủ không chạy lại vì thuộc module khác.
