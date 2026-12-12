# Sửa PR #56 theo quy tắc giỏ hàng và checkout

- Codex hỗ trợ đối chiếu quy tắc nghiệp vụ, tái hiện lỗi, sửa mã và bổ sung kiểm thử theo yêu cầu của Huy.
- API xem trước voucher chỉ tính dòng được chọn có `checkout_eligible`; bộ kiểm tra tên người nhận chấp nhận tên một từ và vẫn từ chối chữ số.
- Kiểm chứng local trên Node 24: hai ca tái hiện thất bại trước khi sửa và đạt sau khi sửa; `npm run check` và `npm run build` đạt; `npm test`: 510 đạt, 0 lỗi, 3 bỏ qua, 2 TODO. Kiểm thử dùng dữ liệu giả lập, chưa chạy SQL Server hoặc VNPay Sandbox.
