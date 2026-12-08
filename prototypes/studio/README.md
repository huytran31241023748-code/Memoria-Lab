# Thử kỹ thuật Studio — Vanh

Mở `prototypes/studio/index.html` qua Live Server hoặc chạy `python3 -m http.server 8080` từ gốc repo. Prototype Canvas 2D được giữ riêng; không đưa vào build Vercel. Studio chính thức dùng Konva.js.

## Phạm vi và hợp đồng dữ liệu

- SP1: 3 ô ảnh, 5×15 cm, PNG 591×1772 px. SP7: 3 ô và vùng QR khóa. SP8: hai thiết kế độc lập 3+1 ô, khổ 5×15 và 10×15 cm (1181×1772 px). Chưa thử các sản phẩm khác/A5.
- Metadata `design_id`, `version_id`, `combo_group_id`, `template_id` là số nguyên mẫu, không phải ID đã được cấp từ SQL. `template_code` giữ mã TPL-*; backend tra mẫu thực tế, không tin ID demo.
- Phần cấu hình gồm `source_images`, `image_transforms`, `text_layers`, `sticker_layers`, `background`, `locked_zones`, `qr_zone`. Khi tích hợp, backend lưu các trường này vào `canvas_config_json`; metadata không thuộc cấu hình canvas.
- Vị trí dùng `slot_index`, `width`, `height`; `z_index` nằm trên từng lớp ảnh/chữ. Vùng khóa có `id`; `qr_zone` dùng `enabled`, `x`, `y`, `width`, `height`, `locked` và chỉ bật ở SP7.
- `source_images[].file_id`, `preview_file_id`, `print_file_id` để NULL vì chưa upload vào kho file/SQL. Tải PNG về máy không tạo file ID. Không gửi payload mẫu trực tiếp vào API đặt hàng.
- QR mã hóa URL thử thuộc `example.invalid` với đoạn mã mẫu dài 128 bit; đây là hằng thử, không phải mã ngẫu nhiên thật và không mở trang kỷ niệm. Khi tích hợp, backend cấp `public_code` ngẫu nhiên tối thiểu 128 bit và URL trang kỷ niệm thật; không tự tạo liên kết trên website khi chưa có trang.

## Lưu/mở và xuất thử

Lưu nháp vào `memoria_studio_proto_save_v3` để không đọc nhầm dữ liệu v2 khác cấu trúc. Bản v2 vẫn giữ nguyên, không tự xóa. Undo/Redo tối đa 20 bước cho mỗi thành phần combo. Chữ tự do tối đa 300 ký tự, caption 60.

Đây là lưu nháp local, chưa có dịch vụ tạo phiên bản SQL. Khi triển khai thật, mỗi bản sửa phải tạo version mới do backend cấp, kiểm tra cặp design_id/version_id và giữ phiên bản đơn cũ độc lập.

PNG ghi pHYs 300 ppi, giới hạn 20 MiB; lề an toàn khoảng 3 mm được đổi về tỷ lệ preview và ẩn khi xuất. QR có quiet zone 4 mô-đun, chặn xuất nếu ma trận sau làm tròn nhỏ hơn 296 px. Cần tải được thư viện QR và font trước khi thử trực tiếp.

## Kiểm thử và giới hạn

Chạy `npm test` tại gốc repo. Bài `backend/tests/studio-prototype.test.js` kiểm tra cấu trúc dữ liệu, lưu/mở, Undo/Redo, combo, xử lý JSON lỗi và metadata PNG bằng Canvas/QR giả lập; không thay thế thử ảnh thật, quét QR hoặc nghiệm thu file in.

Kiểm tra thủ công: nạp SP1/SP7/combo; sửa chữ và bộ lọc từng thành phần; lưu/mở lại; Undo/Redo; xuất đủ hai PNG combo; kiểm tra khổ/ppi và quét QR để thấy đúng URL thử. Chưa xác nhận kết quả quét/in trên thiết bị thật trong đợt sửa này.

Ảnh trên canvas vẫn là khối minh họa. Chưa upload ảnh thật, chưa có API lưu thiết kế, preview/print trong kho bền vững, phiên bản SQL hoặc trang kỷ niệm thực. Không dùng prototype làm bằng chứng các chức năng này đã hoàn thành.

AI hỗ trợ chuẩn hóa payload, kiểm tra hồi quy và làm rõ giới hạn theo yêu cầu trưởng nhóm ngày 09/12/2026; giữ bản thử và lịch sử của thành viên.
