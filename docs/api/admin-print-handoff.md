# Admin — Thiết kế và file sản xuất

Rà ngày 13/12/2026, feature/admin-assets-gd3, HEAD 4c3f9c9. FR-ADM-09; NFR-SEC-01. Theo quyết định 10/12: snapshot lúc mua và thanh toán riêng; không thêm duyệt hoặc COD. Không đổi schema, Studio, checkout hoặc panel khác.

## Hợp đồng

| Endpoint | Đầu vào/đầu ra |
| --- | --- |
| GET /api/admin/print-jobs | q; page; page_size 1–50; file_status; production_status; payment_status. Envelope success/data: items/total/page/page_size/summary |
| GET /api/admin/orders/:orderId/print/detail | item_id bắt buộc; component_no 1/2 cho SP8. Envelope success/data: đúng snapshot, lịch sử và điều kiện khóa |
| GET /api/admin/orders/:orderId/print/preview | Như detail. PNG thiết kế inline; private/no-store/nosniff |
| GET /api/admin/orders/:orderId/print-files | PR49 trả raw {files:[{order_item_id,component_no,file_id,status,mime_type,size_bytes}]} |
| GET /api/admin/orders/:orderId/print-files/:fileId | PR49 trả binary attachment; server phải kiểm tra lại quyền/trạng thái |

Workspace dùng production-workspace.model/service/controller riêng. print-access.controller/service và designs/print-file.model giữ đúng HEAD. Không chép backend PR49, không gọi /print cũ để tải dự phòng. Mọi route workspace yêu cầu phiên Admin thật ở router và service: Guest401, Customer403.

Frontend chỉ bật tải khi workspace đủ điều kiện và danh sách PR49 có đúng một dòng khớp order_item_id/component_no; file_id khớp snapshot; ready, image/png, byte dương không quá20MiB và bằng metadata workspace. Thiếu/lỗi endpoint hoặc hợp đồng không khớp thì khóa kèm lý do. Client không thay thế kiểm tra backend.

Query/ID sai:400 PRINT_INPUT_INVALID. Sai order/item/component:404 PRINT_JOB_NOT_FOUND. Preview thiếu snapshot/metadata:409 PRINT_PREVIEW_NOT_READY. Byte stream khác SQL:422 PRINT_FILE_METADATA_INVALID và hủy stream. Không trả storage key/signed URL/cookie trong payload hoặc bằng chứng.

## Snapshot và trạng thái

Đọc order_items.design_id/version_id; SP8 dùng order_item_components. Khớp design owner/product/combo và cặp design/version, không lấy mới nhất. Tên theo product_name_snapshot. Luôn hiện hai vị trí SP8; thiếu component hiện khóa, không mượn file bên kia. Preview dùng files purpose=preview của đúng thiết kế. Kiểm tra owner/ready/PNG/chưa xóa/byte/kích thước; không lấy thumbnail sản phẩm hoặc ảnh nguồn.

Thanh toán/file/sản xuất độc lập. Sản xuất hiện là trạng thái cấp đơn, chưa có phần trăm hoặc trạng thái riêng component. Tìm kiếm SQL có tham số; lọc/tổng hợp/phân trang ở service sau truy vấn, cần đánh giá hiệu năng khi dữ liệu lớn.

SP7 khóa bảo thủ: qr_linked chỉ xác nhận liên kết memories, không chứng minh QR trên PNG. PR49 lấy order_items.print_file_id/print_file_status cho SP7, khác design_versions.print_file_id của sản phẩm thường. Chỉ mở sau khi tích hợp pipeline và thử PNG tải về có QR đúng. Không hiện Bắt đầu sản xuất/retry file vì chưa có API thật; không tạo thành công giả.

## Phụ thuộc và kiểm chứng

origin/main ccaac2cf1e16a166409047e5d310d88aa3dc7ff9. [PR49](https://github.com/huytran31241023748-code/Memoria-Lab/pull/49) head07879035cc6b1e924d56c09e85bd1e2b7f185eaa còn open lúc rà13/12. main/local chưa có print-files; hiện404 nên tải sản xuất BLOCKED.

Migration chủ PR: 014-file-processing-statuses.sql mở CHECK trạng thái; 015-order-print-files.sql thêm cột/FK trạng thái file SP7; 019-order-print-file-lease.sql sau015 cho worker claim/lease. Pipeline còn có 011-design-version-source-files.sql, 017-design-version-file-ownership.sql và pngjs của chủ module. Tiền tố011/014 trùng migration khác trên main: Huy/chủ module cần chốt manifest/thứ tự, không chạy chỉ theo số. Lượt này không sao chép hoặc chạy các migration/dependency đó.

Khi tích hợp cần thử backend readOrderPrintFile từ chối file không PNG/purpose/owner/ready; source PR49 hiện chưa có chốt MIME=image/png rõ ràng ngay tại API tải. Frontend check không thay validation server. Chưa xác nhận SQL/R2 thật của PR49 hoặc QR composition.

13/12:67 test Node/jsdom/HTTP mock và1 SQL rollback đạt. Local thật14 mục gồm quyền/snapshot/preview R2, ba object print đọc trực tiếp và một mục BLOCKED do API thiếu; không phải14 ca download đạt. [Bằng chứng mới](../kiem-thu/bang-chung/admin-print/review-2026-12-13.json), [bàn giao](../ban-giao/gd3-admin-print.md).

local-api-results.json là lịch sử trước khi bỏ backend download trùng, giữ ngoài commit đề xuất. Fixture7 đơn/8job/10PNG tổng hợp được người dùng cho phép trên DB Assets local và bucket test; paid là SQL thử, không thu VNPay thật. Manifest/credentials ở TEMP; QA logout/khóa sau chạy. Không Azure/production, không browser; UI chờ người dùng.
