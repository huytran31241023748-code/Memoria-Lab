# Khai báo sử dụng AI — GĐ2: Admin, voucher và tài nguyên Studio

- **Thành viên** Lâm Phú Cường
- **Công cụ** ChatGPT/Codex
- **Phần bàn giao** [PR #36](https://github.com/huytran31241023748-code/Memoria-Lab/pull/36)

## Yêu cầu và phần AI hỗ trợ

- **Voucher.** AI hỗ trợ viết và rà soát logic tính giảm giá, kiểm tra phạm vi sản phẩm và giới hạn lượt, giữ lượt, ghi nhận và hoàn lượt. AI hỗ trợ soạn hợp đồng API, câu lệnh kiểm thử SQL và đoạn dọn dữ liệu thử.
- **Admin.** AI hỗ trợ viết khung điều hướng, giao diện danh sách và biểu mẫu voucher, kiểm tra quyền Admin ở API và xử lý trường hợp xóa mã đã có lượt sử dụng.
- **Studio.** AI hỗ trợ viết migration `007`, trích cấu hình và sticker từ catalog Studio của Vanh, tạo ảnh xem trước của mẫu và ảnh nền, đóng gói font kèm giấy phép OFL, lập manifest và cập nhật script build. Cường đối chiếu cấu hình theo sản phẩm, phạm vi sử dụng sticker trong Memoria Lab và tệp bàn giao.
- **Ảnh xem trước Studio.** AI tạo ảnh minh họa chủ đề kỷ niệm, sau đó ghép vào các ô ảnh theo tọa độ từ JSON để tạo 7 PNG cho màn chọn mẫu. Vùng QR của SP7 dùng nhãn minh họa.

## Kết quả đã kiểm chứng

- Cường chạy migration trên SQL Server local và cơ sở dữ liệu thử mới. Kết quả có 7 mẫu với 9 liên kết sản phẩm–thành phần. JSON hợp lệ và chạy lại vẫn có đúng 9 liên kết.
- Cường kiểm tra voucher ở tầng service với SQL Server local. Các ca giảm giá, giới hạn lượt, gọi lặp, giữ và hoàn lượt cho kết quả mong đợi.
- Cường thử tạo, sửa, tạm dừng và xóa mã bằng tài khoản Admin. Customer bị từ chối truy cập. API chặn xóa mã đã có lượt sử dụng. Sau khi dọn dữ liệu thử, danh sách còn hai mã demo.
- `npm run check` và `npm run build` đạt. Kiểm thử frontend đạt 18/18. Đã đối chiếu 46 tệp tài nguyên Studio với bản build `public/`.

## Giới hạn

- Chưa xác nhận checkout và thanh toán qua HTTP, trường hợp hai transaction tranh lượt cuối, hoặc bản tích hợp trên Azure/Vercel.
- Các tab Admin ngoài Voucher hiện ở mức khung. Mẫu Studio có tệp preview và `preview_file_id` trong SQL còn để trống.
