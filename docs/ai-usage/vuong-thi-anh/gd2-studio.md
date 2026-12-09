# Khai báo sử dụng AI - Giai đoạn 2 (Module Studio)

- **Thành viên thực hiện:** Vương Thị Anh (Vanh)
- **Nhánh làm việc:** `feature/product-customization`
- **Công cụ AI sử dụng:** GitHub Copilot (Agent Mode)

## 1. Mục đích và phạm vi sử dụng AI
- **Đồng bộ cấu trúc lưu trữ Studio theo từ điển dữ liệu:** Hỗ trợ rà soát và chuẩn hóa migration, seed và API persistence (`/api/designs`) sang đúng schema chuẩn (`combo_groups`, `designs`, `design_versions`, `design_id`, `version_id`, `version_no`, `canvas_config_json`, `preview_file_id`, `print_file_id`) gắn với người sở hữu và lịch sử phiên bản.
- **Chuẩn hóa cấu trúc JSON canvas & giới hạn tích hợp:** Hỗ trợ đối chiếu schema `canvas_config_json` (`source_images`, `image_transforms`, `text_layers`, `sticker_layers`, `background`, `locked_zones`, `qr_zone`), xử lý ràng buộc `template_id` (`NOT NULL`) và trạng thái tích hợp với module `files` (trả `501 NOT_IMPLEMENTED` khi gắn `file_id` khác `NULL` trước khi `files` hỗ trợ kiểm tra quyền sở hữu).
- **Kiểm thử & cập nhật danh mục API:** Hỗ trợ viết unit test (`backend/tests/designs-persistence.test.js`) và cập nhật trường đầu vào, đầu ra, mã lỗi của `/api/designs` trong `docs/api/README.md`.

## 2. Kiểm tra và chỉnh sửa thủ công
- Loại bỏ các bảng/cột lệch quy ước cũ (`design_combos`, `canvas_json`, `preview_url`, `png_url`) và đảm bảo không tạo fixture giả vượt ranh giới module `templates` / `files`.
- Chạy kiểm thử thực tế trước khi đẩy PR: `node --test backend/tests/designs-persistence.test.js` (PASS 7/7), `npm test` (PASS 193/193), `npm run build` (PASS) và `git diff --check` (PASS).
