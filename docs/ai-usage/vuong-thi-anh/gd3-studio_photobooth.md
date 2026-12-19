# Khai báo sử dụng AI — Giai đoạn 3: Studio & Photobooth

- **Thành viên:** Vương Thị Anh (Vanh).
- **Phạm vi:** luồng Sáng tạo gồm chọn sản phẩm, Photobooth, Studio và xem trước; các lượt mở rộng luồng tải ảnh từ trang sản phẩm và kết nối template.
- **Công cụ AI được ghi nhận:** Gemini hỗ trợ thiết kế luồng, rà UI/UX và đối chiếu scope; Codex hỗ trợ phân tích, chỉnh HTML/CSS/JavaScript và kiểm thử; GitHub Copilot hỗ trợ tạo/cập nhật mã và fixture trong lượt hoàn thiện luồng.

## 1. Hoàn thiện luồng Sáng tạo bốn bước — 2026-12-11

- **Mục đích và việc AI hỗ trợ:** hoàn thiện đường đi cho SP1, SP2, SP3 và SP5 từ chọn sản phẩm, chụp ảnh, chỉnh trong Studio đến xem trước khi in. Gemini hỗ trợ rà scope và trải nghiệm; Codex và Copilot hỗ trợ cập nhật giao diện, JavaScript, bộ khung tích hợp sẵn, menu/footer và kiểm thử.
- **Phần việc cụ thể:** tạo các màn chọn sản phẩm, Photobooth và preview; nối trạng thái sản phẩm, khung đã chọn và ảnh chụp giữa các bước; cập nhật responsive và fixture kiểm tra HTML. Phần giỏ hàng/lưu nháp khi chạy static server vẫn dùng `localStorage` do chưa có backend SQL/cart service trong môi trường đó.
- **Tự kiểm tra và trách nhiệm:** tôi rà scope sản phẩm, kiểm tra các đường đi camera và chuyển bước trên trình duyệt local, chạy `node --check` cho 5 tệp JavaScript, `npm.cmd test` và `git diff --check`. Tôi chịu trách nhiệm với phạm vi, việc rà kết quả và các giới hạn đã ghi; kiểm tra local không xác nhận tích hợp backend.
- **Bằng chứng:** code được ghi trong commit `c53395f`; khai báo ban đầu được thêm trong `88437d4`. Hồ sơ khi đó ghi 371 test đạt, 0 lỗi, 4 bỏ qua do môi trường Windows/SQL và 2 TODO; trình duyệt local được dùng tại `localhost:5500` để kiểm tra camera và luồng giỏ hàng.

## 2. Nối luồng tải ảnh SP1–SP8 từ trang chi tiết sản phẩm — 2026-12-12

- **Mục đích và việc AI hỗ trợ:** nối `source=product-detail` vào giao diện Studio/preview mà vẫn giữ luồng thiết kế tự do riêng. Gemini hỗ trợ đối chiếu scope và lập prompt kiểm thử; Codex hỗ trợ cập nhật giao diện, cách bố trí ảnh và luồng giỏ hàng.
- **Phần việc cụ thể:** hỗ trợ tải/xóa/đổi chỗ ảnh trong từng ô, giữ ảnh phủ kín vùng cắt; thêm bố cục SP6, vùng QR minh họa cố định của SP7 và combo hai phần SP8; ẩn công cụ thiết kế tự do trong luồng tải ảnh; xử lý fallback giỏ hàng cục bộ.
- **Tự kiểm tra và trách nhiệm:** tôi chạy `npm.cmd run check`, `npm.cmd test` và `git diff --check`; kiểm tra luồng trên trình duyệt local tại `localhost:3000` và `localhost:5500` cho SP1–SP8. Tôi ghi rõ rằng QR thật chỉ được ghép sau khi có dữ liệu đơn hàng và static server vẫn cần fallback `localStorage`.
- **Bằng chứng:** các thay đổi và cập nhật log được ghi nhận trong `d0d25e6` cùng các commit mã nguồn trước đó trong nhánh Studio. Hồ sơ commit ghi các lệnh kiểm tra đạt nhưng không ghi số tổng test ở lượt này; không suy ra thêm số liệu.

## 3. Rà phản hồi và nối dữ liệu template cho Studio — 2026-12-12 đến 2026-12-14

- **Mục đích và việc AI hỗ trợ:** sửa các điểm review của PR #46, nạp template sản phẩm từ API thay cho suy đoán cấu hình, đồng bộ dữ liệu khung và bổ sung ca hồi quy cho xuất/tải lại.
- **Phần việc cụ thể:** xử lý phản hồi UI và trạng thái lưu; nối product templates API vào bước chọn và khởi tạo canvas; chuẩn hóa cấu hình khung dùng chung; bổ sung test cho template API, preview, export và retry upload.
- **Tự kiểm tra và trách nhiệm:** tôi rà hợp đồng API và fixture, cập nhật test liên quan trong các commit. Lịch sử commit xác nhận các tệp test được thêm/sửa, nhưng không cung cấp kết quả chạy có số đếm cho từng commit này; vì vậy khai báo không khẳng định các lượt đó có số test đạt cụ thể.
- **Bằng chứng:** `7f94f2d` (xử lý 8 ý kiến review PR #46), `ce3a7f9` (nối product templates API), `e9c9d08` (test export và retry upload), `4bd975a` (gom cấu hình khung), `7528803` (trả template Studio mới nhất từ API sản phẩm).

## 4. Bổ sung chú thích tiếng Việt cho mã nguồn thuộc GD3 — 2026-12-18 đến 2026-12-19

- **Công cụ và phạm vi:** Codex hỗ trợ đọc file, dịch hoặc hiệu chỉnh comment. Tôi giữ nguyên code và chỉ đưa nội dung này vào khai báo GD3 theo chức năng của file trong lịch sử dự án.
- **Các file GD3:** `photobooth.html`, `studio-preview.html`, `studio-select.html`; `css/studio-flow.css`, `css/studio-select.css`, `css/photobooth.css`; `js/pages/studio-preview.js`, `js/photobooth.js`, `js/studio/catalog.js`, `flow-effects.js`, `fonts.js`, `frame-options.js`, `media-url.js`, `template-api.js`; `backend/tests/designs-version-links.test.js`, `designs-version-links-local.integration.js`, `studio-background-local.integration.js`, `studio-preview-cart.test.js` và `studio-scope.test.js`.
- **File dùng chung giữa GD2 và GD3:** `studio.html`, `css/studio.css`, các module Studio lõi như `js/studio/background.js`, `combo.js`, `images.js`, `page.js`, `preview.js`, `qr.js`, `state.js`, `stickers.js`, cùng `backend/tests/studio-page.test.js` và `js/studio/canvas.js`. Các chú thích trong file dùng chung được tính theo lịch sử của đoạn/chức năng được rà, không gán toàn bộ file cho một giai đoạn. `combo.js` và `preview.js` có phần việc ở cả hai giai đoạn; `canvas.js` có nền tảng từ GD2 và phần render queue gần vị trí comment được mở rộng ở GD3.
- **Rà chú thích tiếng Anh:** `backend/src/models/designs/version.model.js` là model dùng chung, nhưng comment về alias sticker được xếp GD3 theo phần tích hợp asset; hai test version-links/background-local được xếp GD3 theo lịch sử tạo và mục đích liên kết tài nguyên Studio/font/nền. Chú thích `css/photobooth.css` thuộc GD3. `backend/database/migrations/designs-schema.sql` thuộc GD2 vì schema thiết kế được tạo trong commit `34a9a80`.
- **Tự kiểm tra và kết quả:** tôi đọc trọn file, rà diff để bảo đảm chỉ thay nội dung comment, chạy `git diff --check` và commit riêng theo từng nhóm. Bằng chứng các commit: `ce5f567` (HTML), `4e476cc` (CSS), `a9bbe75` (JavaScript), `c8f0f83` (Backend), `d6b0669` (rà comment tiếng Anh). Các commit B–F có cả tệp GD2 lẫn GD3; việc phân loại ở đây dựa trên lịch sử/chức năng của file, không coi một commit hỗn hợp là thuộc duy nhất một giai đoạn.

## 5. Phân định phần tích hợp PR #79

Một mục về PR #79 từng được thêm vào file này khi merge `9ad33dc`, do Huy tạo. Mục đó ghi việc tích hợp mẫu hai thành phần SP8 và các kiểm thử liên quan; lịch sử này không phải bằng chứng cho phần AI hỗ trợ cá nhân của tôi nên không được tính vào các mục đóng góp phía trên.
