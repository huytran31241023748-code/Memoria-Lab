# Khai báo sử dụng AI — Dashboard Admin GĐ3

- Người phụ trách: Lâm Phú Cường. Công cụ: Copilot SDK trong VS Code.
- Yêu cầu: triển khai Dashboard Admin theo FR-ADM-07/08, gồm query SQL chỉ đọc, API, UI, fixture local, kiểm thử và bàn giao. Sau khi nhận ảnh tham khảo, đồng bộ UI thành 8 KPI, biểu đồ chọn Doanh thu/Đơn hàng, phân bố trạng thái, ảnh catalog cho top seller và mục Cần xử lý.
- AI hỗ trợ đối chiếu schema/nghiệp vụ; triển khai validator/service/model/query và giao diện; bổ sung hồi quy cho số liệu, quyền, bộ lọc thời gian, response lỗi và request cũ; chuẩn bị fixture SQL local cùng hồ sơ bàn giao.
- SQL Server Express local `PhuCuong\SQLEXPRESS02`, database thử `MemoriaLab_CuongGD3_AdminDashboard`: baseline, seed, fixture, verify, rerun fixture, kiểm tra ngày rỗng và probe có rollback đã chạy qua `sqlcmd` Windows Authentication. Kết quả fixture: gross `1.321.000 VND`, 4 paid orders, AOV `330.250 VND`, 4 đơn không hủy, 2 khách mới, 6 sản phẩm, 1 unpaid, chờ giao 9; shipment đổi `9 → 6 → 9`; SP8 giữ đơn vị combo. Contact trả unavailable vì schema `contact_messages` chưa tồn tại.
- Copilot kiểm tra `GET /admin.html` trả 200 từ source của worktree và API chưa đăng nhập trả 401. Khi Codex tiếp nhận, kết nối Node tới DB thử đã hoạt động.
- Kiểm tra liên quan: `node --test backend/tests/admin-shell.test.js backend/tests/auth-session.test.js backend/tests/admin-dashboard.test.js backend/tests/admin-dashboard-frontend.test.js` — 30 pass, 0 fail. Toàn suite `npm.cmd test` — 565 tests: 559 pass, 0 fail, 4 skipped, 2 todo. Hai TODO cart và bốn skip vẫn là giới hạn, không tính là đạt.
- `npm.cmd run check` đạt: 499 JavaScript, 1.021 links, 368 responsibility files, 48 member-stage lines, 230 report items. `npm.cmd run build` đạt, tạo 296 public files; kiểm tra admin HTML/CSS/JS và ba ảnh catalog trong `public/`. `git diff --check` đạt. Runtime Node `v26.13.1`, npm `11.20.0`; repo yêu cầu Node `24.x`, không đổi Node toàn máy.

## Codex · 12/12/2026

- Tiếp nhận Dashboard, tái hiện lỗi kiểm tra phiên trên Cốc Cốc và truy nguyên đến hai cột hồ sơ còn thiếu trong DB thử. Người dùng tự nhập thông tin đăng nhập. Codex chạy migration hồ sơ đã có trên DB thử và xác nhận cùng cookie chuyển từ `503 AUTH_STORAGE_UNAVAILABLE` sang `200`; Customer bị chặn ở Dashboard với `403 FORBIDDEN`.
- Theo xác nhận của người dùng, cấp Admin cho đúng tài khoản Customer vừa đăng nhập trong DB thử. Xác nhận cùng cookie đọc được vai trò Admin và Dashboard, đối chiếu API/UI với truy vấn SQL thật trong khoảng 10–11/12/2026, và chụp Cốc Cốc ở 1366/768/390 px.
- Chạy lại truy vấn fixture chỉ đọc qua Node `mssql`, bộ Auth/Dashboard liên quan 64/64 đạt và toàn suite 559 đạt, 4 skip, 2 TODO, 0 fail. Chi tiết kiểm thử và giới hạn môi trường ghi trong [bàn giao Dashboard](../../ban-giao/gd3-admin-dashboard.md).

### Chỉnh bố cục và chọn chỉ số

- Theo yêu cầu tiếp theo, Codex chỉnh CSS Grid của panel Dashboard, nối tám nút KPI với biểu đồ và bảng trong dialog, bổ sung chuỗi ngày vào truy vấn/API hiện tại và cập nhật kiểm thử.
- Đã đối chiếu dữ liệu SQL local, API và UI trên Cốc Cốc bằng phiên Admin thật. Hồ sơ kiểm thử gồm chuột/bàn phím, đổi ngày, dialog, chuyển panel, dữ liệu rỗng, lỗi API và ba kích thước màn hình. Chi tiết tại [bàn giao Dashboard](../../ban-giao/gd3-admin-dashboard.md).

### Tinh chỉnh theo ảnh demo và hiệu ứng

- Codex chỉnh vùng Dashboard theo ảnh AI tham khảo của người dùng, thu gọn bộ lọc/KPI, bố cục 60/40, tooltip đa phương thức, mốc trục tự tính và hiệu ứng nhẹ có reduced-motion.
- Kiểm tra Cốc Cốc bằng phiên Admin thật, đối chiếu số liệu hiện có, 24 test liên quan đạt. Chụp ba viewport 1366×900, 768×900 và 390×844. Bằng chứng và giới hạn ghi trong bàn giao. Ảnh AI tham khảo là đầu vào thiết kế.

### Giá trị sản phẩm và đa dạng biểu đồ

- Codex đối chiếu schema/logic checkout, bổ sung thống kê đầy đủ số lượng và giá trị snapshot trước voucher, Top 4 có hai cách xếp hạng, biểu đồ đường/bậc thang/cột theo sản phẩm và thanh trạng thái có tỷ trọng.
- SQL/API bổ sung dùng request hiện tại và schema đã có. Chi tiết nguồn dữ liệu, kết quả đối chiếu và ảnh Cốc Cốc nằm trong bàn giao.

### Rà soát trước commit

- Codex dọn liên kết ảnh trung gian, giữ kết quả thử lịch sử và bộ bốn ảnh nghiệm thu cuối; bỏ heading migration trùng; đổi guard fixture/verify sang đúng tên DB thử.
- Chạy lại fixture hai lượt qua mssql, số dòng 46 bảng và bảy resultsets verify giữ nguyên. Có các lần kết nối timeout, ghi riêng trong bàn giao. Kiểm tra đường dẫn theo tập 26 file và cấu trúc CSV. Lượt này chỉ kiểm tra SQL/tài liệu, giữ bằng chứng UI từ lần nghiệm thu trước.

### Rà bản hợp nhất main

- Codex tiếp nhận merge chưa commit, đối chiếu sáu file giao nhau và giữ các phần Dashboard/main. Chỉnh hai dấu vết trình bày nhỏ, không đổi dữ liệu hoặc API.
- Kiểm chứng cây sau hợp nhất: 603 pass, 0 fail, 4 skip, 2 TODO; check/build đạt; guest API 401 và HTML 200. Chưa có phiên Admin trong công cụ để kiểm tra lại SQL/API/UI và responsive sau hợp nhất; chi tiết trong bàn giao.

### Sửa PR #65 theo thành phẩm PR #49 (13/12/2026)

- Công cụ: Codex. Yêu cầu: đồng bộ main; sửa nhãn trạng thái và công thức hai chỉ số thành phẩm; bổ sung hồi quy và tài liệu.
- AI hỗ trợ rà schema/API PR #49, sửa truy vấn và nhãn API/UI, viết fixture và test SQL/API/DOM, cập nhật bàn giao.
- Đã kiểm chứng trên Node 24.24.0 và SQL Server local riêng: ma trận SP7/SP8 và đối chiếu cùng dữ liệu SQL → API → DOM đạt 2/2. Chỉ xác thực phiên Admin được giả lập; mã truy vấn/API/renderer là thật. Kết quả toàn repo và giới hạn tại docs/kiem-thu/admin-dashboard-pr65.md.
- Chưa thử trình duyệt thật/Azure/Vercel/R2. Không đưa fixture lên Azure, không đổi dữ liệu đơn cũ; chưa commit phần sửa hoặc push.

Codex hỗ trợ bộ lọc nhanh, so sánh kỳ, báo cáo CSV, biểu đồ và SQL thống kê trên PR #69. Đối chiếu bằng test Node 24, HTTP Admin và truy vấn chỉ đọc trên SQL Express QA riêng. Thống kê chưa phản hồi chờ PR #67.
