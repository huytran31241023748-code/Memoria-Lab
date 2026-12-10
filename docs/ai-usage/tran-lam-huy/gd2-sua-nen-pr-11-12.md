# Sửa PR nền GĐ2 theo phạm vi Huy điều chỉnh — 11/12/2026

Công cụ: Codex trong ChatGPT. Huy yêu cầu sửa PR, commit tiếng Việt có Verified; sau đó chốt chỉ cần mức dựng nền, luồng hoàn chỉnh thực hiện ở giai đoạn tiếp theo. Không merge, deploy hoặc chạy SQL Azure trong lần sửa này.

## Đã sửa

- #28: adapter lựa chọn đưa đủ giá trị cố định vào giỏ hiện hữu, có mã option_code/value_code cho điểm nối API; vẫn giữ nhãn hiển thị tương thích localStorage. Giá checkout tiếp tục do backend tính.
- #32: checkbox từng dòng/chọn tất cả đủ điều kiện; tổng tiền theo lựa chọn và lưu cart_item_ids trước checkout; dòng lỗi/chưa hoàn thiện không chặn dòng hợp lệ. Hiện nút bổ sung/chỉnh sửa quay về sản phẩm; luồng editor hoàn chỉnh nối ở GĐ3.
- #34: cấu hình nền màu dùng HEX; chọn mẫu đang có trong bộ đã bàn giao, không ghi JSON tùy ý vào background.value. Tải PNG dùng API có kiểm tra chủ sở hữu, paid và file ready thay cho tải trực tiếp canvas. SP7 chưa cho tải bản in khi pipeline gắn QR chưa xác nhận.
- #34/#43: thống nhất hàm upload, metadata và ràng buộc purpose source/preview/print/avatar; giữ staging/promote, kiểm nội dung/pixel/300 ppi, owner và deleted_at. Avatar vẫn qua endpoint riêng, không tự mở avatar trên endpoint upload công khai.
- Hợp đồng route/test và tài liệu API, migration, kết quả được hợp nhất để không chọn mất phần của thành viên khi ghép. Bảng API mô tả hợp đồng tích hợp, không khẳng định mọi module đã có trong từng nhánh độc lập.

## Để giai đoạn tiếp theo

Camera chọn SP/mẫu trước khi chụp; chuyển ảnh qua đăng nhập; UI upload cố định SP4/6/7/8; nối hoàn chỉnh Studio → giỏ; nhãn Thiết kế của tôi; QR SP7 và tải hai file combo; kiểm thử thiết bị, SQL/R2/email/VNPay thật. Các phần này không dùng làm điều kiện bắt PR nền phải hoàn thiện như sản phẩm cuối cùng.

## Kiểm tra và giới hạn

Chạy kiểm tra cú pháp/cấu trúc, test liên quan và cây ghép thử các PR. SQL/CORS, camera và dịch vụ thật chưa nghiệm thu. Bộ test Studio cũ còn 2 TODO tích hợp; không tính chúng là ca đạt và không ghi chức năng đã hoàn thành. Kết quả cuối và commit xác thực ghi trong phản hồi bàn giao. Không đổi schema hay chạy script DB chung. Giữ lịch sử tác giả và các commit trước của thành viên.
