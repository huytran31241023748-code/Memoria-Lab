# Bộ sticker Studio

Bộ tài nguyên gồm 24 sticker SVG do Cường đóng gói để bàn giao cho Vanh tích hợp vào Studio của Memoria Lab.

## Nguồn và định dạng

Bộ sticker do nhóm Memoria Lab tạo cho Studio với AI hỗ trợ, theo nhật ký Studio của Vanh. Các tệp SVG được tách từ `js/studio/sticker-catalog.js` tại commit `131c343`.

Mỗi sticker là một tệp SVG có khung vẽ 128 × 128. Có thể mở trực tiếp tệp SVG trong VS Code hoặc trình duyệt để xem trước.

## Danh mục và tích hợp

Tệp `assets/studio/manifest.json` ghi mã tài nguyên `stk_*`, mã `studio_id` mà Studio sử dụng và đường dẫn đến từng tệp SVG. Khi tích hợp, dùng `studio_id` để đối chiếu với danh mục sticker trong Studio.

## Quyền sử dụng

Bộ sticker chỉ được sử dụng trong dự án Memoria Lab. Phạm vi này bao gồm cung cấp các tệp SVG để Studio tải và hiển thị, chỉnh sửa sticker trong Studio, xuất ảnh xem trước và in thiết kế của khách hàng qua Memoria Lab.

Việc phát hành bộ sticker thành gói tài nguyên riêng hoặc tái sử dụng trong dự án khác nằm ngoài phạm vi này.

## Phạm vi thư mục

Thư mục này chứa tài nguyên sticker công khai của Studio. Ảnh nguồn của khách hàng được quản lý qua luồng tải ảnh riêng. Mẫu chỉnh sửa dùng các tệp cấu hình trong `assets/studio/templates/`.