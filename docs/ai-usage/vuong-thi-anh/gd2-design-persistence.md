# Chuẩn hóa persistence thiết kế Studio

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.
- **Nhánh làm việc:** `feature/product-customization` ở lượt đầu; các lượt Studio tiếp theo được ghi nhận trên `feature/studio-konva`.

## 1. Mục đích và phạm vi sử dụng AI
- **Đồng bộ cấu trúc lưu trữ Studio theo từ điển dữ liệu:** Hỗ trợ rà soát và chuẩn hóa migration, seed và API persistence (`/api/designs`) sang đúng schema chuẩn (`combo_groups`, `designs`, `design_versions`, `design_id`, `version_id`, `version_no`, `canvas_config_json`, `preview_file_id`, `print_file_id`) gắn với người sở hữu và lịch sử phiên bản.
- **Chuẩn hóa cấu trúc JSON canvas & giới hạn tích hợp:** Hỗ trợ đối chiếu schema `canvas_config_json` (`source_images`, `image_transforms`, `text_layers`, `sticker_layers`, `background`, `locked_zones`, `qr_zone`), xử lý ràng buộc `template_id` (`NOT NULL`) và trạng thái tích hợp với module `files` (trả `501 NOT_IMPLEMENTED` khi gắn `file_id` khác `NULL` trước khi `files` hỗ trợ kiểm tra quyền sở hữu).
- **Kiểm thử & cập nhật danh mục API:** Hỗ trợ viết unit test (`backend/tests/designs-persistence.test.js`) và cập nhật trường đầu vào, đầu ra, mã lỗi của `/api/designs` trong `docs/api/README.md`.

## 2. Tự kiểm tra, chỉnh sửa và chịu trách nhiệm
- Tôi đối chiếu migration, seed, API và kiểm thử với từ điển dữ liệu cùng hợp đồng của `templates` và `files`; loại bỏ các tên bảng/cột cũ (`design_combos`, `canvas_json`, `preview_url`, `png_url`) và không tạo fixture giả vượt ranh giới module.
- Tôi trực tiếp rà đầu vào, đầu ra, quyền sở hữu và trạng thái file trước khi bàn giao. Các kết quả ở từng lượt bên dưới chỉ áp dụng cho môi trường và ca kiểm tra đã ghi; phần chưa thử với SQL Server, Azure, R2 hoặc trình duyệt thật được nêu riêng.
- Bằng chứng ở lượt đầu: `node --test backend/tests/designs-persistence.test.js` đạt 7/7, `npm test` đạt 193/193, `npm run build` và `git diff --check` đạt.
