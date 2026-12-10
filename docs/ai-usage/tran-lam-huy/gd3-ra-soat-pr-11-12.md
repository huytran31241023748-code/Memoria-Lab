# Rà soát PR Memoria Lab — 11/12/2026

## 1. Phạm vi và căn cứ

Theo yêu cầu Huy: kiểm tra xung đột, cấu trúc tầng, tên biến/trường và luồng; sửa lỗi nhỏ, ghi yêu cầu sửa phần lớn; commit tiếng Việt có Verified. Không merge, deploy, đổi secret hoặc chạy SQL trên Azure.

Căn cứ: bảng dữ liệu Huy cung cấp trong phiên; quyết định chốt mới về VNPay, bỏ duyệt, đăng nhập khi giỏ có ảnh/lưu nháp, chỉ thanh toán dòng đủ điều kiện, Studio SP1/2/3/5 và QR SP7; AGENTS.md và PROJECT-CONTEXT.md. Không xem những phần GĐ3 chưa có là bằng chứng PR GĐ2 đã hoàn thành.

Mốc main được kiểm tra: `4f105870705d2205db8395ed419ae09332df3c12`. Các kết quả dưới đây là tại mốc này, không cam kết nhánh sẽ không phát sinh xung đột sau khi main thay đổi.

## 2. Kết quả theo PR

| PR | Kết luận và hành động |
| --- | --- |
| [43 — Tài khoản](https://github.com/huytran31241023748-code/Memoria-Lab/pull/43) | Đã sửa riêng lỗi nhỏ migration avatar và thêm ca SQL local có điều kiện. Các xung đột với upload Studio ghi ở mục 4, chưa xử lý thay nhóm. Avatar chưa nghiệm thu toàn luồng. |
| [40 — Báo cáo tài nguyên](https://github.com/huytran31241023748-code/Memoria-Lab/pull/40) | Đã thêm cập nhật đối chiếu main, giữ nguyên báo cáo kiểm tra cũ làm lịch sử. Tránh giao sửa lại những lỗi tài nguyên Cường đã sửa. |
| [34 — Studio](https://github.com/huytran31241023748-code/Memoria-Lab/pull/34) | Giữ nguyên code vì cần điều chỉnh nhiều phần luồng/schema/upload dùng chung. Yêu cầu cụ thể ở mục 3. |
| [32 — Giỏ/đơn](https://github.com/huytran31241023748-code/Memoria-Lab/pull/32) | Giữ nguyên code vì UI và backend chưa khớp toàn bộ luồng chọn dòng. Backend đã có nhiều quy tắc mới; không giao làm lại các phần đã có. |
| [28 — Sản phẩm](https://github.com/huytran31241023748-code/Memoria-Lab/pull/28) | API/query dùng đúng nhiều trường SQL đã chốt; chưa sửa code vì phần nối ảnh/Studio/giỏ theo scope mới gồm nhiều module. Không kết luận API sản phẩm sai chỉ vì luồng mới chưa hoàn tất. |

### Bản sửa đã đưa lên

- PR #43, `45b91da02174f4bcfe5b0d41245b4a710d3e750e`: **Sửa ràng buộc loại file avatar sau migration 006**. Migration cũ chỉ mở rộng `CK_files_1`; `006` có thể thêm hoặc tạo riêng `CK_files_purpose` vẫn từ chối avatar. Bản sửa nhận cả hai tên, kiểm tra tất cả định nghĩa trước khi thay, giữ các loại file cũ, dùng `WITH CHECK`; chạy sau 006. Không đổi tên cột/ID hoặc tự chạy script lên DB chung.
- PR #43, `cf4ef0cef12e3684b604e39f98584b22a0b03d1a`: **Bổ sung kiểm thử ràng buộc migration avatar**. Test SQL thật cho baseline, chỉ CHECK của 006, hai CHECK, chạy lại, giữ loại cũ, từ chối MIME/dung lượng/avatar sai. Chỉ bật bằng `AVATAR_MIGRATION_SQL_TEST_DATABASE_CONFIRM` bằng tên SQL_DATABASE Test, SQL_SERVER local; dữ liệu thử rollback. Trong phiên này test bị bỏ qua vì không có SQL Test; không tính là đã chạy SQL đạt.
- PR #40, `8de97e5e2af96a277df891dac9863a5a8c8abe66`: **Cập nhật báo cáo tài nguyên Studio theo main**. Thêm 19 dòng, không xóa nội dung gốc. 7 nền đã đúng HEX; 5 asset đã có license_status; manifest ví dụ/3 README đã cập nhật; preview đã thay bằng ảnh minh họa. Không xác nhận quyền sử dụng ngoài metadata nguồn hoặc nghiệm thu Studio.

Cả ba commit trên đã đọc lại GitHub API: `verification.verified=true`, `reason=valid`. Tạo qua giao diện GitHub để có chữ ký GitHub; không giả Verified bằng nội dung commit. Giữ commit cha và đóng góp của thành viên.

## 3. Nội dung cần thành viên sửa — chưa sửa thay

### Vanh — PR #34

1. `js/studio/state.js:66,83`: vẫn ghi `background.value` bằng JSON.stringify({color,frame_style}), trong khi hợp đồng và assets hiện tại dùng mã màu/đường dẫn. Chốt một cách lưu với reader/validator/canvas, không nhét metadata vào giá trị màu; kiểm thử lưu → mở → export cùng bộ template trên main.
2. `studio.html:106` và `js/studio/page.js`: vào trực tiếp menu Studio vẫn có input upload ảnh; chưa thấy camera/getUserMedia trong các file Studio PR này. Nối chọn SP1/2/3/5 → mẫu → chụp → sửa; phân biệt nguồn vào từ trang sản phẩm để nhận ảnh đã upload, bảo toàn trạng thái khi đăng nhập.
3. `js/studio/page.js:416–438`: tải PNG trực tiếp từ canvas chưa có điều kiện đơn đã thanh toán/file sẵn sàng. Cần đưa thao tác tải thành phẩm về đúng điều kiện đã chốt. Không coi bản PNG tải được là đơn đã đặt/đã thanh toán.
4. Nút chuẩn bị file giỏ hiện gọi lưu và hoàn tất export; chưa thấy POST cart/items hoặc chuyển cùng bộ design_id/version_id/options sang giỏ trong file này. Nối với PR #32 và #28 bằng hợp đồng ID, giữ ảnh sau lỗi/đăng nhập. Không dựng lại giỏ riêng.
5. Kiểm thử Studio → giỏ còn 2 TODO. Sau khi ghép backend giỏ, cập nhật fixture và chạy tích hợp thật; không bỏ TODO rồi coi mock là nghiệm thu. Không yêu cầu nhét SP4/6/7/8 vào Studio tự do.

### Quyên — PR #32

1. `js/cart/server-cart.js:73–80`: vẫn dùng has_unavailable_items để chặn toàn giỏ. Cần chặn từng dòng qua checkout_eligible; dòng không khả dụng/chưa đủ ảnh vẫn giữ lại, dòng hợp lệ được chọn vẫn thanh toán.
2. `renderServerItem` chưa có checkbox chọn dòng, trạng thái và nút bổ sung/hoàn thiện/chỉnh sửa. `js/checkout/selection.js` đã có saveCheckoutSelection, nhưng trang giỏ chưa gọi. Thêm chọn từng dòng/chọn tất cả đủ điều kiện, tổng tiền theo dòng được chọn, lưu lựa chọn trước checkout và xử lý khi dòng thay đổi.
3. Backend đã nhận cart_item_ids, kiểm tra thiết kế/preview/print, mapping component_no và xóa đúng dòng chọn; VNPay thành công chuyển approved với nhãn Chờ sản xuất. Giữ các phần này và bổ sung test UI, không quay lại duyệt thiết kế.
4. `backend/src/services/orders/qr-link.service.js:18–23` trả pending nếu Huy chưa bàn issueOrderItemQr. Đây là phụ thuộc của Huy: đơn SP7 hiện chưa chứng minh đã có QR thật. Khi nối phải kiểm tra QR ổn định khi tạo đơn, gắn bản in, nội dung kỷ niệm chỉ mở sau thanh toán; xử lý lỗi rõ ràng, không tuyên bố QR đã xong.
5. Cập nhật phần mô tả PR cũ còn nhắc pending_review/duyệt/bản sửa; ghi rõ bản cập nhật mới là quyết định hiệu lực.

### Kim Anh — PR #28

1. `js/product-detail/purchase-controls.js:32–37`: Tùy chỉnh chỉ focus ghi chú, chưa đưa SP1/2/3/5 vào Studio với ảnh và lựa chọn. `photo-slot.js` chỉ tạo object URL xem trước; đối tượng ảnh không đi vào customization thêm giỏ. Cần hợp đồng truyền/giữ ảnh, ID nguồn sau upload và tuyến cho nhóm sản phẩm cố định SP4/6/7/8.
2. Thêm giỏ đang gọi hàm local với options theo nhãn hiển thị. PR #32 dùng API và option_code/value_code. Cần adapter từ DTO `{group,code,optionLabel,label}` sang payload quy định, chọn đủ cả lựa chọn cố định một giá trị; đăng nhập khi có ảnh, khách chưa có ảnh được giữ giỏ trình duyệt rồi merge sau đăng nhập.
3. Giữ SQL parameterized theo products/product_components/product_options/product_option_values, mapping product_id thành id ở DTO là adapter frontend, không tự đổi tên cột SQL. Không tin giá frontend khi checkout.
4. Kiểm thử: SP1 và SP5 nhận đúng số ảnh; SP8 hai thành phần 3+1 và phụ thu/hộp đúng; đổi mẫu không mất ảnh; đăng nhập quay lại đúng bước; ảnh thật tồn tại sau reload, không chỉ preview blob. SQL sản phẩm thật hiện chưa chạy trong phiên này.

### Quang/Huy — PR #43

Sau bản sửa nhỏ, vẫn cần chạy 006 → các migration tài khoản đúng thứ tự trên SQL Test, kiểm tra schema rồi mới áp dụng DB dùng chung theo quy trình; cấu hình CORS bucket theo origin thực tế; thử trình duyệt PUT → complete → đọc avatar → reload/đổi tài khoản/logout. Không ghi avatar đã nghiệm thu. Giữ avatar riêng với source/preview/print khi giải quyết xung đột với Vanh.

## 4. Xung đột và tích hợp

Cả 5 PR ghép riêng với main tại mốc kiểm tra đều không có conflict văn bản. Chưa merge bất kỳ PR nào.

Kiểm tra thêm 10 cặp nhánh bằng git merge-tree; các cặp có conflict:

| Cặp PR | File conflict |
| --- | --- |
| 43 + 34 | backend/database/migrations/README.md; backend/src/models/uploads/file.model.js; backend/src/services/uploads/receive.service.js; backend/src/validators/uploads/validation.validator.js; docs/kiem-thu/ket-qua.csv |
| 43 + 28 | backend/tests/route-contracts.test.js; docs/api/README.md; docs/kiem-thu/ket-qua.csv |
| 34 + 28 | docs/kiem-thu/ket-qua.csv |

7 cặp còn lại không conflict văn bản tại các head được chụp. Kết quả cặp chỉ là cảnh báo về phần cùng sửa, chưa thay thế kiểm tra cây tích hợp tất cả sau khi cập nhật main. Không chọn nguyên file ours/theirs để giải quyết vì sẽ mất phần avatar hoặc cơ chế upload/export của Studio. Cần giữ: purpose riêng, chữ ký hàm upload tương thích, kiểm tra deleted_at/quyền sở hữu/ready, storage_key sau promote và toàn bộ ca route/test của các module.

## 5. Kiểm tra đã thực hiện

Dùng 5 worktree riêng, dựng cây ghép thử từng PR + main bằng merge-tree/read-tree; không tạo merge commit hoặc cập nhật main. Node.js 24.22.3. Chạy npm run check, npm test, npm run build.

| Cây ghép thử | Test đạt | Lỗi | Bỏ qua | TODO | Check/build |
| --- | ---: | ---: | ---: | ---: | --- |
| #43 trước sửa nhỏ | 223 | 0 | 1 | 0 | Đạt |
| #43 sau sửa nhỏ + test SQL có điều kiện | 223 | 0 | 2 | 0 | Đạt |
| #40 | 203 | 0 | 1 | 0 | Đạt |
| #34 | 257 | 0 | 1 | 2 | Đạt |
| #32 | 262 | 0 | 1 | 0 | Đạt |
| #28 | 226 | 0 | 2 | 0 | Đạt |

Kiểm tra thêm trên head riêng: #32 có 35 test shipping lỗi vì nhánh thiếu model listApplicableRates hiện có trên main; cây ghép main đã đạt 262. Vì vậy cần đồng bộ main trước khi thành viên tự chạy, không sửa ngược API shipping để làm nhánh cũ qua test. #34 npm test trả mã 0 nhưng 2 ca TODO có lỗi chưa triển khai giỏ; báo riêng, không tính là 2 ca đạt.

Đã parse manifest và 7 template JSON, kiểm tra đường dẫn không thiếu, parse 24 SVG và đối chiếu license_status/README/preview của main. Không kiểm thử browser nghiệp vụ website thật, SQL Server/Azure, R2 CORS, email thật, VNPay Sandbox, camera thiết bị hoặc in/QR thực tế. Check/test/build đạt không đồng nghĩa đã nghiệm thu triển khai.

## 6. Ghi nhận sử dụng AI

Công cụ: Codex trong ChatGPT. Đầu vào: yêu cầu và schema Huy cung cấp, code/PR/main thực tế, quyết định scope mới. AI hỗ trợ rà diff, truy vấn/mapping, merge-tree, chạy kiểm tra, sửa migration nhỏ và cập nhật báo cáo. Các lỗi luồng lớn giữ nguyên để chủ module sửa; người phụ trách cần đọc, giải thích và nghiệm thu lại. Không cung cấp secret hoặc dùng dữ liệu khách thật. Nhật ký này là báo cáo rà soát, không thay nghĩa vụ viết Word của thành viên.
