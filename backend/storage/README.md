# Dữ liệu runtime riêng tư
Ảnh nguồn, preview, PNG in và bản sao chia sẻ lưu trong Cloudflare R2 private bucket; không lưu trên filesystem tạm của Vercel Function hoặc thư mục public. Không commit dữ liệu runtime hay secrets R2.

API khách chỉ xin presigned PUT cho ảnh nguồn, rồi gọi complete để backend xác minh object thực trước khi đánh dấu metadata `ready`. R2 CORS phải giới hạn `AllowedOrigins` đúng application origin (localhost cho phát triển và HTTPS origin đã xác nhận cho deployment), `AllowedMethods` chỉ `PUT`, `GET`, `HEAD`; `AllowedHeaders` chỉ `Content-Type`; không dùng wildcard origin.

SQL lưu `file_id` và `storage_key`, không lưu URL ký lâu dài. URL đọc được ký ngắn hạn, trả với `Cache-Control: private, no-store`; endpoint riêng tư lọc theo `user_id`, `purpose` và `status`. Không phục vụ bucket công khai. QR/file in cần luồng kiểm tra quyền chuyên biệt.

R2 account ID, access key, secret key và bucket đi trong biến môi trường backend. Chưa cấu hình secrets thật hoặc xác minh deployment bằng cách đọc tài liệu này.
