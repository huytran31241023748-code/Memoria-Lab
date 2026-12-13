# Bàn giao GĐ3 — Dashboard Admin

**Chủ phần việc:** Lâm Phú Cường
**Nhánh:** `feature/admin-dashboard-gd3`, nền `origin/main` tại `0e61d6ff6b90f80c81376a1747775c0b8ce936e7` (đã có khung Admin PR #52).
**Trạng thái:** Dashboard mở rộng đã triển khai; SQL fixture và xác thực bằng cookie đã kiểm chứng trên SQL Server local. Xem kết quả Cốc Cốc và đối chiếu dữ liệu bên dưới.

## Phạm vi

Bộ ảnh trong repository dùng bốn ảnh nghiệm thu cuối cùng tại phần “Bổ sung giá trị sản phẩm, biểu đồ và tỷ trọng trạng thái”. Các mô tả kết quả thử bên dưới vẫn ghi nhận phiên bản được kiểm tra ở từng lượt. Chín ảnh trung gian được giữ riêng trên máy, ngoài bộ file bàn giao.

Dashboard nằm trong panel `#dashboard`, dùng route `GET /api/admin/dashboard`, middleware Admin và SQL schema hiện có. Bộ lọc và tám nút KPI ở trên biểu đồ chi tiết toàn chiều rộng. Phần dưới gồm Trạng thái đơn hàng, Sản phẩm bán chạy kèm ảnh catalog và Cần xử lý. SQL đọc dữ liệu nghiệp vụ. Fixture chỉ chạy trên database local tên `MemoriaLab_CuongGD3_AdminDashboard`.

## Cách tính và nguồn dữ liệu

| Chỉ số | Cách tính |
| --- | --- |
| Doanh thu | Mỗi đơn một lần từ `orders.grand_total`, chỉ khi có payment attempt VNPay `environment='sandbox'`, `status='succeeded'`, chữ ký hợp lệ, số tiền khớp, VND, response/transaction code thành công và `amount=grand_total`; lọc theo `payment_attempts.responded_at`. Là doanh thu gộp trước hoàn tiền, không dựa vào browser Return. Giao dịch thành công lịch sử vẫn nằm trong doanh thu gộp dù đơn sau đó hủy/hoàn. |
| Đơn thanh toán / giá trị trung bình | Đếm distinct order đã thanh toán VNPay hợp lệ. Giá trị đơn trung bình là doanh thu gộp chia số đơn trên, làm tròn VND gần nhất; cả hai bằng 0 khi không có giao dịch hợp lệ. |
| Tổng đơn | `COUNT(*)` từ `orders`, `order_status <> 'cancelled'`, lọc `orders.created_at`; gồm đơn unpaid. |
| Khách hàng mới | `COUNT(*)` từ `users` với `role='customer'`, lọc `users.created_at`; loại Admin. |
| Sản phẩm đã bán / bán chạy | Số lượng hàng là tổng `order_items.quantity` của đơn không hủy đã thanh toán hợp lệ. Bảng top lấy số lượng theo sản phẩm; không join `order_item_components`, do đó một dòng SP8 là một combo. Tên/ảnh lấy từ catalog sau khi tổng hợp quantity. |
| Chờ giao | `SUM(order_items.quantity)` thuộc đơn không hủy tạo trong kỳ và shipment **hiện tại** `ready_to_ship`. Đây không phải thống kê lịch sử trạng thái. SP8 được đếm theo số combo. |
| Đơn chưa thanh toán | Đếm `payment_status='unpaid'` theo `orders.created_at`; không gộp `needs_review` hay trạng thái hoàn tiền. |
| Trạng thái đơn | Phân bố trạng thái hiện tại của đơn không hủy tạo trong kỳ, tách biệt trạng thái payment/shipment. |
| Cần xử lý | Số hiện tại, độc lập bộ lọc thời gian: dòng đơn có thành phẩm lỗi, đơn đã trả tiền thiếu file ready, thanh toán cần đối soát, yêu cầu contact mới. Nguồn không có schema trả unavailable (`count: null`), không giả số 0. |

Tất cả khoảng ngày theo `Asia/Ho_Chi_Minh`, đầu bao gồm/cuối không bao gồm và chuyển sang UTC+7. Revenue, orders, customers, items, status và shipments được aggregate riêng trước khi ghép; action queue là trạng thái hiện tại. Dãy ngày bao gồm ngày không dữ liệu; không có thông tin cá nhân trong response.

## API và giao diện

`GET /api/admin/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD` dùng `requireAuth` + `requireRole('admin')`. Validator từ chối ngày thiếu/sai, thứ tự sai, tham số lạ và khoảng trên 366 ngày bằng `400 ADMIN_DASHBOARD_FILTER_INVALID`. Response có khoảng lọc, múi giờ, đơn vị; doanh thu, paid orders, average order value, tổng đơn, khách mới, sản phẩm đã bán, unpaid; `daily`, `bestSellingProducts`, `readyToShip`, `orderStatuses` và `actionItems`. Tiền trả dạng chuỗi số nguyên VND; count trả số nguyên hoặc `null` nếu nguồn chưa được theo dõi.

Mỗi nút KPI chọn một chuỗi bằng dữ liệu của request hiện tại. Chọn lại khoảng ngày giữ KPI đang xem. Doanh thu, số đơn đã thanh toán, giá trị đơn trung bình và số lượng bán dùng ngày thanh toán hợp lệ. Đơn đã tạo và đơn hiện chưa thanh toán dùng ngày tạo đơn. Khách mới dùng ngày tạo tài khoản. Chờ giao dùng biểu đồ thanh ngang theo sản phẩm trong `readyToShip.products`. Bảng chi tiết mở trong dialog, chung dữ liệu với biểu đồ. AOV ngày dùng `null` để hiển thị “Không phát sinh đơn”, còn KPI cả kỳ lấy tổng doanh thu chia tổng số đơn thanh toán hợp lệ.

Trạng thái tải, rỗng, 401/403 và lỗi có nút thử lại được xử lý trong panel. Request cũ bị hủy hoặc loại khỏi kết quả khi gửi bộ lọc mới. Quay lại panel giữ dữ liệu và lựa chọn. Cần xử lý phản ánh trạng thái hiện tại và độc lập với bộ lọc ngày.

## SQL thử local

**Máy chủ:** SQL Server local `PhuCuong\SQLEXPRESS02`, Windows Authentication, SQL Server 16.0.1000.6 (EngineEdition 4).
**Database mới:** `MemoriaLab_CuongGD3_AdminDashboard`. Không có database cùng prefix trước khi tạo; database thử được giữ lại sau lượt kiểm tra. Không dùng Azure hoặc database thật.

Trên database trống đã chạy theo thứ tự:

1. `backend/database/create-tables.sql` — tạo baseline, xác nhận đủ 46 bảng.
2. `backend/database/verify-schema.sql` — đối chiếu đủ 46 bảng/schema baseline.
3. `backend/database/seed.sql` — 8 sản phẩm, 34 tỉnh và danh mục demo dùng cho fixture.
4. Chạy `backend/database/verify-admin-dashboard-local.sql` trước fixture: revenue/orders/customers đều 0; hai ngày trả về 0; list bán chạy/chờ giao rỗng.
5. `backend/database/admin-dashboard-fixture-local.sql` — insert-only, idempotent, có guard tên DB/local engine/baseline. Fixture gồm failed-only, failed-then-success, callback lặp, nhiều dòng hàng, SP8 hai component, đơn hủy/đã hoàn, mốc đầu/cuối kỳ, Admin và Customer.
6. Chạy lại fixture và verify; kết quả không đổi. Tổng hợp thực tế: doanh thu gộp `1.321.000 VND`, 4 đơn thanh toán hợp lệ, giá trị trung bình `330.250 VND`; 4 đơn không hủy, 2 Customer mới, 6 sản phẩm đã bán, 1 đơn unpaid; doanh thu theo ngày `378.000` và `943.000`; bán chạy SP1/SP4/SP8 mỗi nhóm 2; chờ giao 9 đơn vị, SP8 là 2 combo; trạng thái gồm 1 `awaiting_payment`, 3 `in_production`. Action hiện tại: 0 file in lỗi, 4 đơn paid thiếu file sẵn sàng, 0 payment cần đối soát; contact unavailable vì `contact_messages` chưa tồn tại trong baseline local. Đơn đã hủy/hoàn góp 445.000 vào gross revenue nhưng không vào orders, best sellers hay chờ giao; callback lặp/attempt lỗi không nhân doanh thu; SP8 không nhân đôi theo component.
7. Thử chuyển shipment của fixture `DASH-GD3-A` từ `ready_to_ship` sang `shipping`: một shipment được cập nhật, chờ giao đổi `9 → 6`; khôi phục lại `ready_to_ship`, kết quả trở về 9.

Không có migration Dashboard; không seed asset/catalog vào DB dùng chung. Test data là giả, chỉ nằm trong database local nói trên. Có thể chạy lại baseline verify, seed, fixture và truy vấn theo hướng dẫn; không xóa hoặc sửa database khác.

## Kiểm thử lần đầu và sửa phiên đăng nhập

- Copilot đã chạy baseline, fixture, verify, bộ lọc không có dữ liệu, probe trong transaction/rollback và đổi shipment bằng `sqlcmd` Windows Authentication. Ngày 12/12/2026, Codex chạy lại truy vấn verify qua Node `mssql`, xác nhận SQL Server 16.0.1000.6 và đúng database thử. Số liệu fixture khớp mục SQL thử local.
- Trên Cốc Cốc ở `http://127.0.0.1:3113`, khi chưa có cookie, `GET /api/auth/me` trả `401 AUTH_REQUIRED` và trang hiện form. Người dùng tự đăng nhập, `POST /api/auth/login` trả 200 và trình duyệt nhận cookie HttpOnly, SameSite=Lax. Với cookie đó, `GET /api/auth/me` trả `503 AUTH_STORAGE_UNAVAILABLE` (request ID `15eeb89c-c8eb-4b66-a913-099aa0c4f84e`). Frontend giữ trạng thái lỗi và hiện “Chưa thể kiểm tra phiên đăng nhập. Vui lòng tải lại trang để thử lại.”
- Thử chặn riêng request `/api/auth/me` bằng công cụ mạng Cốc Cốc trong một tab phụ. Request không có phản hồi HTTP và trang hiện thông báo lỗi kiểm tra phiên ở trạng thái `error`.
- SQL Server báo 207 vì bảng `dbo.users` thiếu `birth_date` và `gender` mà truy vấn gia hạn phiên cần trả về. Codex chạy [migration hồ sơ hiện có](../../backend/database/migrations/auth-profile-fields.draft.sql) với kiểm tra đúng tên DB thử và SQL Server Express, bổ sung hai cột nullable. Cùng cookie trả `200` trên `/api/auth/me` sau migration. Phiên Customer trả `403 FORBIDDEN` tại Dashboard. Khi gặp lỗi tương tự, kiểm tra metadata cột trước khi chẩn đoán cấu hình kết nối.
- Người dùng tự đăng nhập bằng tài khoản Customer của mình và xác nhận cấp Admin cho chính tài khoản đó trên DB thử. Codex cập nhật đúng một bản ghi `active` sau khi lấy ID từ phiên thật. Với cùng cookie, `GET /api/auth/me` trả `200`, vai trò `admin`. Sau khi chọn 10–11/12/2026 trên UI, `GET /api/admin/dashboard?from=2026-12-10&to=2026-12-11` trả 200. Đối chiếu đồng thời bảy resultsets SQL, response và UI. Cả tám KPI, hai ngày trong biểu đồ/bảng, trạng thái đơn, sản phẩm bán chạy/chờ giao và bốn action đều khớp. Chuyển biểu đồ từ doanh thu sang đơn hàng đổi đúng trạng thái nút và tiêu đề.
- Bộ kiểm tra tập trung Auth, Admin shell và Dashboard chạy với `node --test --test-concurrency=1` trên bảy file `auth-header`, `auth-frontend`, `auth-session`, `auth-http`, `admin-shell`, `admin-dashboard` và `admin-dashboard-frontend`. Kết quả 64 pass, 0 fail, không skip/TODO.
- `npm.cmd test`: 565 tests, 559 pass, 0 fail, 4 skipped, 2 todo. Bốn skip là kiểm tra migration SQL local, quyền tạo symlink trên Windows, SQL catalog integration và upload migration SQL local; hai TODO cart bị chặn vì cart service chưa triển khai/fixture SQL chưa sẵn sàng, không tính là pass.
- `npm.cmd run check`: đạt, 499 tệp JavaScript, 1.021 liên kết, 368 tệp có trách nhiệm, 48 dòng thành viên/giai đoạn và 230 mục báo cáo.
- `npm.cmd run build`: đạt, tạo 296 file công khai; xác nhận `public/admin.html`, `public/css/admin.css`, `public/js/admin/dashboard.js` và ba ảnh catalog được tham chiếu có mặt. `git diff --check` đạt.
- HTTP tại `http://127.0.0.1:3113/admin.html#dashboard` được phục vụ từ thư mục nguồn của worktree `D:\Memoria-Lab-admin-dashboard`, trả 200 và có heading mới; API chưa đăng nhập trả 401 như mong đợi.
- Kiểm tra Cốc Cốc ở 1366 px, 768 px và 390 px. Ảnh của lượt thử này được lưu riêng trên máy, ngoài bộ file bàn giao. KPI xếp 4/2/2 cột, không tràn ngang toàn trang. Ở 390 px, cuộn trong khung bảng bán chạy để xem hết cột số lượng. Ảnh dùng API và DB local thật; tên hiển thị và ảnh tài khoản được ẩn khi chụp.
- Kiểm thử trên Node `26.13.1` và npm `11.20.0`; `engines.node` của repo yêu cầu Node `24.x`.
- Chưa xác minh Azure SQL, Vercel hoặc kết nối môi trường triển khai. Không sửa nội dung Word/Google Docs.

## Kiểm thử bố cục và tám chỉ số ngày 12/12/2026

- Server từ đúng worktree chạy bằng `npm.cmd run start:auth-local` ở `http://127.0.0.1:3113/admin.html#dashboard`. Cốc Cốc dùng phiên Admin thật, `/api/auth/me` và Dashboard trả 200. SQL Server local 16.0.1000.6, DB `MemoriaLab_CuongGD3_AdminDashboard`.
- Khoảng 06–12/12/2026, tám KPI khớp SQL → API → UI. Doanh thu gộp 1.837.000 VND, 6 đơn đã tạo, 5 đơn thanh toán, AOV 367.400 VND/đơn, 3 khách mới, 10 sản phẩm đã bán, 10 sản phẩm hiện chờ giao và 2 đơn hiện chưa thanh toán. Ngày 10/11/12 lần lượt có AOV 189.000/471.500/516.000 VND. Các ngày 06–09 có AOV `null`. Chờ giao theo SP3/SP1/SP4/SP8 lần lượt 4/2/2/2.
- Chọn tám KPI bằng chuột, dùng Tab/Enter/Space, đổi khoảng ngày ở mỗi chế độ và quay lại panel. Đổi KPI hay quay lại panel giữ một bộ dữ liệu. Dialog mở đúng bảng, đóng bằng nút Đóng hoặc Escape và trả focus về nút mở. Khoảng 01–02/01/2001 hiện trạng thái rỗng. Gửi tham số lạ tới API thật cho kết quả 400 và hiện lỗi với nút Thử lại, lần tiếp theo trả 200.
- Ở 1366 px có bốn KPI mỗi hàng và ba khối cuối cùng căn mép trên. Ở 768 px có hai KPI mỗi hàng, ba khối cuối xếp dọc để bảng rộng đủ. Ở 390 px cả trang Dashboard dùng một cột. Kiểm tra không tràn ngang trang hoặc bảng bán chạy ở ba kích thước. Ảnh 1366 px · Doanh thu, 768 px · Chờ giao và 390 px · Giá trị đơn trung bình ẩn tên và ảnh tài khoản. Các ảnh trung gian của lượt này được lưu riêng trên máy, ngoài bộ file bàn giao.
- Bộ kiểm tra liên quan đạt 32/32. `npm.cmd test` có 561 pass, 0 fail, 4 skip và 2 TODO. `npm.cmd run check`, `npm.cmd run build` và `git diff --check` đạt. Môi trường chạy Node 26.13.1 và npm 11.20.0. Chưa kiểm tra bản triển khai Azure/Vercel.

## Đầu vào bàn cho module khác

### Bổ sung giá trị sản phẩm, biểu đồ và tỷ trọng trạng thái

Top 4 hiển thị hạng, ảnh catalog, tên/mã sản phẩm, số lượng, giá trị sản phẩm trước voucher và tỷ trọng. Giá trị là tổng snapshot `order_items.line_total`, gồm phụ thu, trước voucher cấp đơn và chưa gồm phí vận chuyển. Nguồn là đơn không hủy có thanh toán VNPay Sandbox hợp lệ trong kỳ. Payment attempts được gom mỗi đơn một lần. SP8 cộng số combo trên dòng hàng. Mẫu số tỷ trọng bao gồm tất cả sản phẩm đủ điều kiện.

API bổ sung `productSales` đầy đủ và `productSalesTotalVnd` trong request hiện tại. Kết quả truy vấn thứ ba trả mọi sản phẩm, model tiếp tục ánh xạ cùng bảy resultsets, service giữ trường `bestSellingProducts` Top 5 tương thích. Top 4 mặc định xếp số lượng giảm dần, tùy chọn giá trị giảm dần; đồng hạng dùng ID sản phẩm tăng dần.

Ánh xạ biểu đồ theo tám KPI gồm doanh thu đường thẳng và vùng tô; đơn tạo cột; đơn thanh toán cột mảnh; AOV đường ngắt khi không phát sinh; khách mới đường bậc thang theo ngày; sản phẩm bán cột theo sản phẩm; chờ giao thanh ngang theo sản phẩm; unpaid cột theo ngày tạo của nhóm đơn hiện chưa thanh toán. Bảng chi tiết dùng cùng điểm dữ liệu. Thanh trạng thái có nhãn số đơn/phần trăm theo tổng đơn không hủy tạo trong kỳ.

Đối chiếu truy vấn SQL độc lập qua thời điểm thanh toán đầu tiên với API/UI trên Cốc Cốc và phiên Admin thật, khoảng 06–12/12/2026. SP1 có 2 sản phẩm/178.000 VND, SP3 có 4/516.000 VND, SP4 có 2/200.000 VND, SP8 có 2 combo/498.000 VND. Tổng 10 sản phẩm/combo và 1.392.000 VND trước voucher. Xếp số lượng theo SP3/SP1/SP4/SP8, xếp giá trị theo SP3/SP8/SP4/SP1. Tỷ trọng tính trên 1.392.000 VND. Phân bố trạng thái lần lượt 2 awaiting_payment (33,3%), 1 completed (16,7%) và 3 in_production (50%).

Bộ kiểm tra liên quan đạt 34/34, gồm dữ liệu sáu sản phẩm để kiểm tra mẫu số vượt Top 4, đồng hạng theo ID, thay đổi xếp hạng tại chỗ và giữ trường Top 5 cũ. Đây là test unit/jsdom. Kiểm tra live dùng dữ liệu hiện có trong DB thử, so sánh với truy vấn độc lập không join trực tiếp attempts/components. Đã kiểm tra tooltip focus/chạm, dialog/Escape/trả focus, chọn nhanh và reduced-motion. Lượt kiểm thử có SQL pool timeout, đã khởi động lại riêng Node server rồi xác nhận phiên Admin/SQL hoạt động. Azure/Vercel chưa được xác minh.

Ảnh [desktop · đường doanh thu](../kiem-thu/bang-chung/admin-dashboard-sales-1366-revenue-2026-12-12.png), [desktop · bậc thang khách mới](../kiem-thu/bang-chung/admin-dashboard-sales-1366-customers-2026-12-12.png), [tablet · cột sản phẩm](../kiem-thu/bang-chung/admin-dashboard-sales-768-sold-2026-12-12.png) và [mobile · chờ giao](../kiem-thu/bang-chung/admin-dashboard-sales-390-waiting-2026-12-12.png). Toàn bộ viewport kiểm tra không tràn ngang. Tên và ảnh sản phẩm sử dụng catalog thực tế trong dự án.

### Tinh chỉnh giao diện theo ảnh demo ngày 12/12/2026

Ảnh demo do người dùng cung cấp là ảnh AI dùng tham khảo thiết kế. Bằng chứng triển khai là ảnh Cốc Cốc lấy từ phiên Admin và SQL local thật.

Tiêu đề và bộ lọc đặt cùng hàng ở desktop. KPI cao tối thiểu 98px, icon 36px, số liệu 26px, viền đơn và nền blush cho lựa chọn hiện tại. Biểu đồ cao 260/240/220px ở desktop/tablet/mobile, dùng thang đo tự chọn mốc 1/2/2,5/5 theo bậc mười. Tooltip hiển thị giá trị chính xác bằng hover, focus và chạm. Bảng sản phẩm rộng 60% bên trái, Trạng thái đơn và Cần xử lý xếp dọc bên phải với gap 16px. Thanh trạng thái dùng tổng đơn làm mẫu số.

Hover KPI/nút/dòng bảng chuyển nhẹ 160ms, KPI nâng 1px. Khi đổi KPI vùng biểu đồ fade 200ms. Dialog xuất hiện 180ms và dịch 4px. Chế độ reduced-motion tắt các chuyển động này. Số liệu KPI cập nhật trực tiếp.

Đã kiểm tra đủ tám KPI, chuột và bàn phím, đổi ngày, dialog/Escape/trả focus, chọn nhanh, reduced-motion, chuyển panel, khoảng rỗng, API thật trả 400 và thử lại 200. SQL/API/UI khớp các số liệu của khoảng 06–12/12/2026. Có lúc SQL local timeout, kiểm tra lại kết nối thành công rồi tiếp tục bằng phiên thật. 24 test Dashboard/frontend/shell đạt. Giới hạn triển khai vẫn là môi trường local.

Ảnh tại 1366×900, 768×900 và 390×844 của lượt tinh chỉnh này được lưu riêng trên máy, ngoài bộ file bàn giao. Ảnh chụp toàn trang bằng viewport tương ứng. Font, ảnh catalog, header/sidebar và nội dung thực tế theo hệ thống đang chạy. Tại tablet, phần dưới xếp dọc để giữ bảng dễ đọc.

- **Vanh:** dùng hợp đồng `bestSellingProducts[].quantity` và `readyToShip.products[].quantity`; SP8 giữ một dòng/đơn vị combo. Không tách/cộng hai `order_item_components` thành hai combo. Dashboard chỉ đọc số lượng và không thay đổi engine/chụp/chỉnh ảnh.
- **Huy:** schema cần dùng đã có trong baseline. Không có DDL/migration để áp dụng. Khi tích hợp Azure, đối chiếu schema hiện hành, quyền SELECT của tài khoản ứng dụng trên các bảng nguồn và kết quả truy vấn; mọi migration hoặc thay đổi quyền vẫn theo quy trình Huy quản lý. SQL local thành công không chứng minh Azure/Vercel sẵn sàng.

## Rà soát trước commit ngày 12/12/2026

Fixture và verify đã đổi guard từ mẫu tên sang so sánh đúng `MemoriaLab_CuongGD3_AdminDashboard`, giữ chặn Azure. Fixture giữ kiểm tra baseline, sản phẩm phụ thuộc và transaction. Migration hồ sơ Auth tiếp tục là tiền điều kiện đã có.

Đã chạy fixture hai lượt qua Node mssql trên SQL Server local 16.0.1000.6, EngineEdition 4 và đúng DB thử. Kiểm tra số dòng cả 46 bảng trước/sau từng lượt đều bằng nhau, bảy resultsets verify trước/sau cũng bằng nhau. Trong đó có 7 orders, 8 order_items, 7 payment_attempts, 2 payment_events và 2 order_item_components. Khoảng 10–11/12/2026 giữ gross 1.321.000 VND, 4 paid orders, 4 đơn không hủy, 6 sản phẩm đã bán và 9 sản phẩm chờ giao. Lượt kết nối đầu bằng mssql và các lần chẩn đoán bằng SQLCMD gặp timeout; hai lượt fixture thành công nêu trên được xác minh bằng mssql.

Kiểm tra tập 26 file cùng các file đã tracked cho phép giải quyết mọi liên kết mà không cần chín ảnh trung gian. Số cột CSV kết quả là 14 và CSV lỗi là 12. Các ảnh trung gian giữ nguyên trên máy. Lượt này kiểm tra SQL và tài liệu; bằng chứng giao diện cuối vẫn thuộc lượt nghiệm thu đã ghi bên trên.

## Rà bản hợp nhất `origin/main` ngày 12/12/2026

Trên nhánh `feature/admin-dashboard-gd3`, `HEAD` là `5fa91a7` và `MERGE_HEAD` là `babed61`; người dùng đã bắt đầu `git merge --no-commit --no-ff origin/main`. Sáu file giao nhau (`admin.html`, `css/admin.css`, `backend/tests/admin-shell.test.js`, `backend/database/migrations/README.md`, `docs/api/README.md`, `docs/kiem-thu/ket-qua.csv`) được rà từng diff. Dashboard, logo chữ/mobile, favicon, trang tài khoản Admin, test mới và các dòng kết quả của main đều được giữ. Chỉ bỏ một dòng trống trong `admin.html` và khoảng trắng cuối dòng ở README migration. Index không còn conflict hoặc tracked unstaged; chín ảnh trung gian vẫn ngoài index.

Trên cây mã sau hợp nhất: `npm.cmd test` có 609 ca: 603 pass, 0 fail, 4 skip, 2 TODO. Hai TODO Studio vẫn báo DB chưa cấu hình trong test không có SQL; không được tính là đạt. `npm.cmd run check` đạt (534 JS, 1.042 liên kết); `npm.cmd run build` tạo 348 file công khai; `git diff --cached --check` đạt. Server nguồn tại `http://127.0.0.1:3113/admin.html#dashboard` trả HTML 200; request không cookie tới `/api/auth/me` và `/api/admin/dashboard` đều 401. Không có phiên Admin/cookie trong công cụ tiếp nhận, nên chưa thử lại API Dashboard bằng phiên thật, SQL/UI, điều hướng avatar hay ba viewport sau hợp nhất. Bằng chứng SQL/API/UI và ảnh phía trên thuộc lượt kiểm tra trước hợp nhất; không coi là nghiệm thu bản hợp nhất.

## Sửa PR #65 ngày 13/12/2026 — thành phẩm sau PR #49

- Đã fetch và merge `origin/main` tại `5ff4833` vào nhánh `feature/admin-dashboard-gd3` (merge local `605b6b7`). Main có merge PR #49 tại `c0bfb13`, migration 015/019 và service/API thành phẩm SP7. Chưa commit phần sửa và chưa push.
- Dashboard API và UI cùng hiển thị `approved` là **Chờ sản xuất**. Hai mã `pending_review`/`needs_revision` được giữ để đọc lịch sử, có hậu tố **(trạng thái cũ)**. Không đổi mã trạng thái hoặc chuyển đơn cũ. Danh sách trạng thái và aria-label dùng cùng nhãn; tooltip/bảng KPI chỉ hiển thị chuỗi KPI, không có bảng ánh xạ trạng thái riêng.
- `paidOrdersMissingReadyFiles`: đếm đơn paid chưa hủy một lần. SP1–SP6 lấy file đúng phiên bản đã mua; SP7 lấy `order_items.print_file_id` và bắt buộc trạng thái dòng ready; SP8 đủ hai component. File phải đúng chủ đơn, purpose print, status ready và chưa xóa.
- `failedPrintFiles`: giữ key API, đổi đơn vị sang dòng đơn và nhãn **Dòng đơn có thành phẩm lỗi**. Đếm trực tiếp từng `order_item_id` với điều kiện OR/EXISTS, vì vậy hai nguồn lỗi hoặc hai thành phần SP8 lỗi chỉ tính một dòng. Bắt cả SP7 failed chưa có file. Chỉ xét đơn paid chưa hủy; nguồn file bỏ file đã xóa/sai chủ/sai purpose. Trạng thái failed trên dòng SP7 vẫn phản ánh lỗi dù file liên kết đã xóa. Không đếm file lỗi mồ côi.
- Link `#print` giữ nguyên, trỏ panel `data-admin-panel="print"` trong admin.html; không tự lọc lỗi.

### Kiểm thử local của lượt sửa

Môi trường: Node **24.24.0**, SQL Server local `PhuCuong\SQLEXPRESS02`, database riêng `MemoriaLab_CuongGD3_AdminDashboard`. Cấu hình local được nạp từ file môi trường không đưa vào Git. Áp dụng 015, 019, 021 và 017 trên DB này; 019 cần `sqlcmd -I` (QUOTED_IDENTIFIER ON). Không dùng Azure. DB baseline dùng ràng buộc files kiểu CK_files_1…7 nên 022 báo thiếu CK_files_status; không bỏ ràng buộc hay sửa migration để ép chạy. Hai cột 015 và schema cần cho truy vấn đã được kiểm chứng bằng test SQL thật; không tuyên bố đã thử toàn bộ hạ tầng upload/QR/R2.

`backend/tests/admin-dashboard-local.integration.js` là bộ thử opt-in. Chạy từ repo bằng Node 24:

~~~powershell
node --env-file=backend/.env.auth-local --test --test-concurrency=1 backend/tests/admin-dashboard-local.integration.js
~~~

Cần baseline/seed/fixture Dashboard hiện có và migration 015; lượt cuối cũng đã áp dụng 019, 021, 017 và thử lại thành công với ràng buộc ownership. File `admin-dashboard-print-fixture-local.sql` chỉ dùng thông qua bộ thử trên, từ chối DB khác/Azure và yêu cầu transaction. Ma trận SQL rollback toàn bộ; ca API/UI tạo fixture độc lập có mã ngẫu nhiên, commit để API đọc từ kết nối thật rồi xóa đúng các ID đã tạo trong finally. Không sửa trạng thái/dữ liệu đơn cũ. Chỉ phiên Admin được giả lập; truy vấn mssql, model, service, HTTP API và renderer DOM dùng mã thật.

| Ca | Kết quả |
| --- | --- |
| SP7 file thiết kế ready nhưng thiếu QR; pending/processing/failed | Vẫn thiếu thành phẩm |
| SP7 thành phẩm đúng chủ/purpose/ready/chưa xóa | Không thiếu |
| SP7 sai chủ/sai purpose/file pending/file đã xóa | Vẫn thiếu |
| SP7 failed chưa có file | Một dòng lỗi |
| SP7 failed và file failed | Một dòng lỗi, không đếm trùng |
| File đã xóa | Không đếm nguồn file lỗi; vẫn đếm trạng thái failed của dòng SP7 |
| Một đơn hai dòng thiếu và lỗi | Một đơn thiếu, hai dòng lỗi |
| Đơn hủy hoặc chưa paid | Không tính cả hai chỉ số |
| SP8 thiếu một file / đủ hai file / cả hai lỗi | Thiếu / không thiếu / một dòng lỗi |
| Cùng fixture SP7 failed qua SQL → HTTP API → DOM | Khớp: 1 dòng lỗi và 5 đơn thiếu (4 đơn baseline + 1 fixture); approved hiển thị Chờ sản xuất; href #print |

Bộ thử local đạt 2/2; kiểm tra DOM nhãn trạng thái/trợ năng và API/service thuộc npm test. Đây là kiểm tra DOM bằng jsdom, chưa chụp lại trên trình duyệt thật và chưa kiểm tra Azure/Vercel. Xem [kết quả sửa PR65](../kiem-thu/admin-dashboard-pr65.md) cho lệnh và kết quả kiểm tra toàn repo.

### File bàn giao của lượt sửa

- `backend/database/queries/admin-dashboard.sql`
- `backend/src/services/admin/dashboard.service.js`, `js/admin/dashboard.js`
- `backend/database/admin-dashboard-print-fixture-local.sql`
- `backend/tests/admin-dashboard.test.js`, `admin-dashboard-frontend.test.js`, `admin-dashboard-local.integration.js`
- `docs/api/README.md`, tài liệu bàn giao này, `docs/kiem-thu/admin-dashboard-pr65.md`, hai CSV kiểm thử và khai báo AI Dashboard.

Chín ảnh untracked từ lượt trước đã có sẵn khi bắt đầu; không thuộc phần sửa này và được giữ nguyên.

Kết quả toàn repo cuối: **634 pass, 0 fail, 4 skip, 2 TODO** trên Node 24.24.0; check/build/diff-check đạt. Danh sách trên còn có bằng chứng `docs/kiem-thu/bang-chung/admin-dashboard-pr65-2026-12-13.json`. Hai TODO Studio/Cart có sẵn được ghi trong báo cáo kiểm thử.

## Phân tích và xuất báo cáo GĐ3

`GET /api/admin/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD` giữ xác thực Admin và quy ước khoảng ngày Việt Nam. Response bổ sung các trường sau.

| Trường | Ý nghĩa |
| --- | --- |
| `heatmap[]` | `weekday` từ 0 (Thứ 2) đến 6, `slot` từ 0 đến 7 (mỗi ô ba giờ), `orders` theo ngày tạo của đơn chưa hủy. Tổ hợp vắng mặt có số đơn bằng 0. |
| `voucherUsage` | `uses`, `discountVnd` toàn kỳ từ lượt consumed theo consumed_at của đơn chưa hủy và discount_total đã ghi trên đơn. Top 5 theo số lượt, đồng hạng xếp theo mã. `usedCount` trên mỗi mã là lượt tích lũy reserved + consumed như trang Voucher. `limit: null` nghĩa là không giới hạn. |
| `reviewRatings[]` | `stars`, `count` từ đánh giá visible theo ngày tạo. Trung bình có trọng số từ các nhóm sao. Tổng bằng 0 thì điểm trung bình chưa xác định. Số chưa phản hồi chờ nền PR #67. |

So sánh chỉ tải khi bật, dùng kỳ liền trước có cùng số ngày. Chênh lệch tương đối bằng (hiện tại − kỳ trước) / kỳ trước. Không tính với mẫu số bằng 0, AOV thiếu đơn hoặc hai chỉ số trạng thái hiện tại. Bộ nhớ đệm so sánh giữ tối đa bốn kỳ trong 60 giây. Làm mới chủ động đọc lại kỳ đang xem.

Danh sách gần đây dùng `GET /api/admin/orders?page=1&page_size=5`, xếp theo thời điểm tạo mới nhất, độc lập bộ lọc ngày. `page_size` tùy chọn từ 1 đến 20, mặc định 20. Xem nhanh dùng chung nội dung với trang Đơn hàng. CSV xuất trong trình duyệt từ lần tải thành công, có BOM UTF-8, tiền VND nguyên và không chứa thông tin người nhận.
