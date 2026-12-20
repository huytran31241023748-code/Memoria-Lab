# Khai báo sử dụng AI — GĐ6: Đề xuất sản phẩm cá nhân hóa · Frontend

- **Thành viên:** Vũ Trọng Huy (Vũ Huy)
- **Ngày thực hiện:** 18/12/2026
- **Công cụ AI:** Claude Code (mô hình Claude Opus 5.5) trong ứng dụng Claude Desktop, làm việc trên repo local `D:\PTUD\Memoria-Lab`. Có dùng agent con đọc web cho phần tham khảo.
- **Bàn giao:** nhánh local `feature/vu-huy-faq-redesign` (từ `main` `09f353b`), nối tiếp phần FAQ chưa commit. Chưa commit, chưa push, chưa tạo PR. Thành viên tự kiểm tra rồi quyết định commit.
- **Tài liệu kỹ thuật:** [docs/recommendation](../../recommendation/README.md)

## Yêu cầu đầu vào

- Section "Dành riêng cho bạn" trên trang chủ, gồm ba trạng thái:
  - Khách mới: "Khám phá những món quà dành cho bạn".
  - Đã tìm hoặc xem: "Dựa trên những gì bạn quan tâm".
  - Đã mua: "Gợi ý tiếp theo dành cho bạn".
- Thẻ có ảnh, giá, lý do và nút xem chi tiết. Không hiện điểm số hay nhãn "AI".
- Có trạng thái loading, empty, error và fallback; responsive ở 1366/1024/768/390 px.
- Tách `recommendation-api.js`, `recommendation-ui.js`, `recommendation-tracking.js` và `css/home-recommendation.css`.
- Tích hợp tối thiểu: không viết lại hero, danh mục, sản phẩm nổi bật, header hay footer; không đổi logic tìm kiếm, giỏ hàng, yêu thích.

## Phần AI hỗ trợ

- **Đọc code:** `index.html`, `render-products.js` (`createProductCard`), `js/cart/persistence.js` (sự kiện `cartUpdated`), `js/wishlist/init.js` (nút `[data-wishlist-button]` gọi `stopPropagation` và phát `memoria:wishlist-change`), `purchase-controls.js`, token màu trong `style.css`.
- **Tracking:** `search` khi submit form hoặc có `?q=`; `view` ở trang chi tiết; `cart_add` bằng cách so số lượng trước/sau `cartUpdated`; `wishlist_add` bằng listener pha capture kết hợp xác nhận `aria-pressed`. Chỉ lắng nghe, không sửa module khác. Tôn trọng GPC/DNT. Bỏ sự kiện `rec_click` của bản nháp vì đặc tả chỉ có 4 loại.
- **Giao diện:** dùng lại `createProductCard` để giữ ảnh, giá, "Xem chi tiết", "Thêm vào giỏ". Thêm chip lý do (`textContent`, không chèn HTML), khung giữ chỗ khi tải, thông báo rỗng. Khi API lỗi thì dùng danh mục đang có trên trang với nhãn trung tính. CSS chỉ dùng token chung và có hỗ trợ giảm chuyển động.

## Tệp đã tạo hoặc sửa

- **Tạo:** `js/recommendation/recommendation-{api,ui,tracking}.js`, `css/home-recommendation.css`, `backend/tests/recommendation-frontend.test.js`, `docs/recommendation/{research-and-design,testing-report,setup-guide,README}.md`.
- **Sửa (chỉ thêm):**
  - `index.html`: 1 link CSS, 3 script, 1 section trước "Sản phẩm nổi bật".
  - `products.html`, `product-detail.html`: mỗi trang 1 script.
  - `backend/tests/frontend.test.js`: loại khối mới khỏi phép băm DOM nền.
  - `docs/architecture/frontend-files.json`, `script-load-order.json`, `CHANGELOG.md`.

## Kết quả kiểm thử (chạy thật trong phiên)

| Kiểm tra | Kết quả |
| --- | --- |
| jsdom (`recommendation-frontend.test.js`) | 7/7 đạt: ba trạng thái, loading, empty, fallback khi lỗi, ẩn khi không có dữ liệu, cart_add/wishlist_add, GPC, thứ tự nạp. |
| Trình duyệt, localhost:3210 | Khách mới thấy "Khám phá…" với 4 sản phẩm bán chạy. Sau khi tìm "quà sinh nhật" và xem SP7: "Dựa trên những gì bạn quan tâm"; SP7 có lý do "Bạn đã xem gần đây", SP2/5/3 có lý do "Hợp với nhu cầu “quà sinh nhật” bạn đã tìm". Cookie khách không đọc được bằng JS. |
| Responsive | 1366/1024/768/390 px: lần lượt 4/3/2/1 cột, không tràn ngang. |
| `npm run check`, `npm run build`, `git diff --check` | Ghi trong [testing-report.md](../../recommendation/testing-report.md). |

## Phần thành viên trực tiếp kiểm tra

_(Vũ Huy tự ghi sau khi đọc diff và thử lại: luồng đã kiểm tra, phần chỉnh sửa thêm, quyết định commit. AI không điền thay phần này.)_

## Hạn chế

- Ở 1024 px, 4 thẻ chia thành 3 + 1 theo lưới chung của dự án.
- Luồng thêm giỏ của sản phẩm cần thiết kế (SP7) chưa chạy lại trên trình duyệt; `cart_add` mới kiểm bằng jsdom và HTTP.
- Bản khai báo chưa được thêm vào bảng tổng hợp `AI_USAGE_LOG.md`, vì việc đó đổi tổng số bản ghi và cần leader đồng ý.

## Nguồn tham khảo

MDN Fetch API và AbortSignal.timeout. W3C WAI-ARIA APG landmark không đọc được trong phiên (công cụ chặn). URL trong [research-and-design.md](../../recommendation/research-and-design.md).
