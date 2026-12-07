# Triển khai Memoria Lab trên Vercel

Huy trực tiếp triển khai Vercel, thiết lập SQL Server và cấu hình kết nối thực tế; quản lý cấu trúc CSDL/thứ tự script. Yến chuẩn bị mã lớp kết nối mssql/pool và phụ trách kho file. Chủ module tự làm SQL, cung cấp biến môi trường và cách kiểm tra. Tài liệu này chốt hướng triển khai, chưa xác nhận cấu hình, dịch vụ hoặc website đã hoạt động.

## Các phần cần có

- Vercel chạy frontend và Express theo cấu trúc được cấu hình cho dự án. Kiểm tra Root Directory, điểm vào Express, tài nguyên tĩnh và API. Cấu trúc HTML gốc/server local hiện tại chưa được tự động chuyển chỉ bằng tài liệu này.
- SQL Server chạy trên máy chủ mà Vercel kết nối được; SSMS local không tự cung cấp database public. Local và môi trường triển khai có cấu hình, quyền và dữ liệu riêng phù hợp.
- Ảnh khách, thiết kế/PNG phát sinh dùng kho file bền vững; SQL giữ metadata và quyền. Không dùng ổ tạm của Function hoặc public folder để lưu ảnh riêng tư.
- Phiên đăng nhập theo cơ chế Quang chốt phải dùng được qua các lần gọi; không phụ thuộc duy nhất vào bộ nhớ một tiến trình.

## Thiết lập một lần và cập nhật sau đó

1. Huy kết nối repository, chọn `main` làm Production; kiểm tra quyền kết nối GitHub/Vercel.
2. Cấu hình runtime, thư mục/điểm vào Express và tài nguyên tĩnh theo cách deploy đã chọn. Với tích hợp Express của Vercel, tài nguyên tĩnh nằm ở `public/`; không mặc định `express.static()` local sẽ chạy tương tự. Thay đổi mã/cấu trúc chỉ thực hiện sau khi đối chiếu với chủ file.
3. Điền biến SQL, kho file, email, auth và VNPay trong môi trường phù hợp. Secret không vào Git. Preview không mặc định dùng chung dữ liệu Production.
4. Kiểm tra HTTPS, health/readiness, tài nguyên tĩnh và API. `ready` thành công chỉ chứng minh kết nối SQL, không chứng minh schema/seed hoặc nghiệp vụ đã đủ.
5. Bàn URL ổn định cho VNPay return/IPN và QR. Kiểm tra callback đến đúng môi trường; quyền xem Preview không được vô tình chặn callback dùng để thử.
6. Nhánh chức năng → PR → kiểm tra Preview/kiểm tra module → review → merge `main`. Theo cấu hình Git mặc định, Vercel tạo deployment mới; chỉ ghi website cập nhật sau khi deployment thành công và kiểm tra nhanh đúng commit.
7. `package.json` khai báo thư viện/lệnh; không sửa tệp này mỗi lần merge để kích hoạt deployment. `vercel.json` chỉ tạo khi phương án cấu hình thực tế cần; không thêm cấu hình phỏng đoán.
8. Script SQL áp dụng theo phiên bản và quyền riêng; không tự chạy seed hoặc migration phá dữ liệu trong mỗi build. Sao lưu trước thay đổi có ảnh hưởng. Rollback code không tự rollback SQL hoặc file.

## Bàn giao

Ngày 04: môi trường nền, URL và cấu hình để các chủ module dùng từ ngày 05. Ngày 09: bản chung từ module 08. Ngày 12: bản ứng viên từ patch 11; nghiệm thu bản đó ngày 13.

Ghi URL, commit, phiên bản SQL, kho file, phạm vi đã thử và lỗi ở [bảng phiên bản](phien-ban.md). Chưa có máy chủ SQL/kho file/email hoặc cấu hình thật thì ghi chặn, không tự chọn gói trả phí hay đưa credential lên repo.

Nguồn: [Git deployments](https://vercel.com/docs/git), [Express](https://vercel.com/docs/frameworks/backend/express), [Function runtimes](https://vercel.com/docs/functions/runtimes). Chỉ dẫn cần được đối chiếu khi thiết lập thực tế.
