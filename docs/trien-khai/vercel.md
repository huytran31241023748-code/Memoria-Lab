# Triển khai Memoria Lab trên Vercel

Huy trực tiếp triển khai Vercel, thiết lập SQL Server và cấu hình kết nối thực tế; quản lý cấu trúc CSDL/thứ tự script. Yến chuẩn bị mã lớp kết nối mssql/pool và phụ trách kho file. Chủ module tự làm SQL, cung cấp biến môi trường và cách kiểm tra. Repository đã bổ sung điểm vào và build frontend cho Vercel; kết quả build/local không xác nhận deployment, kết nối Azure từ Vercel hoặc nghiệp vụ đã hoạt động.

## File nguồn và bản triển khai

Thành viên tiếp tục sửa HTML ở gốc và các thư mục `css/`, `js/`, `images/`, `assets/` theo phân công. Không chuyển file nguồn vào `public/` và không sửa bản sao trong đó.

| File | Vai trò | Người phụ trách |
| --- | --- | --- |
| [app.js](../../app.js) | Điểm vào Express cho Vercel; dùng API hiện có, không mở cổng local | Huy |
| [backend/src/app.js](../../backend/src/app.js) | Tạo ứng dụng chung; chế độ local giữ phục vụ trang nguồn, chế độ Vercel để CDN phục vụ frontend | Nền tảng; Huy điều chỉnh triển khai |
| [backend/src/server.js](../../backend/src/server.js) | Chạy local qua `npm start`, giữ nguyên cách mở/đóng server | Nền tảng |
| [scripts/build-public.js](../../scripts/build-public.js) | `npm run build` tạo lại `public/` từ HTML gốc, favicon và tài nguyên công khai | Huy |
| [vercel.json](../../vercel.json) | Đóng gói riêng frontend sinh tự động và Function Express từ gốc repository | Huy |

`public/` là đầu ra sinh tự động và đã được bỏ qua trong Git. Build lấy cả các trang HTML mới thêm ở gốc; giữ đường dẫn tương đối và nội dung nguồn. Chỉ lấy các định dạng frontend cho phép trong bốn thư mục công khai; bỏ file ẩn, README/SQL và `package.json`, từ chối symlink. Không lấy `backend/`, `docs/`, `.env`, `node_modules/` hoặc `backend/storage/` vào bản công khai. Muốn thêm định dạng công khai mới, cập nhật danh sách trong script và kiểm tra phạm vi xuất file.

Chạy từ gốc repository:

```sh
npm ci
npm run build
npm run check
npm test
```

`npm test` kiểm tra thêm bản xuất frontend và API/quyền bằng mô phỏng local; vẫn cần kiểm tra deployment thật. Không có lệnh build nào tự chạy migration hoặc seed. Local vẫn dùng `npm start`/`npm run dev`; không cần build trước mỗi lần sửa giao diện local.

## Các phần cần có

- Vercel chạy frontend và Express trong cùng dự án. Chọn Root Directory là gốc repository, không phải `backend/`; `vercel.json` dùng hai builder: `@vercel/static-build` chạy build rồi thu `public/` lên CDN; `@vercel/node` đóng gói `app.js` cho Express. Tuyến filesystem ưu tiên file công khai, các đường còn lại chuyển vào Express. Không cấu hình chỉ xuất một website tĩnh hoặc rewrite mọi API về `index.html`.
- SQL Server chạy trên máy chủ mà Vercel kết nối được; SSMS local không tự cung cấp database public. Local và môi trường triển khai có cấu hình, quyền và dữ liệu riêng phù hợp.
- Ảnh khách, thiết kế/PNG phát sinh dùng kho file bền vững; SQL giữ metadata và quyền. Không dùng ổ tạm của Function hoặc public folder để lưu ảnh riêng tư.
- Phiên đăng nhập theo cơ chế Quang chốt phải dùng được qua các lần gọi; không phụ thuộc duy nhất vào bộ nhớ một tiến trình.
- Upload ảnh 10 MB hoặc PNG in 20 MiB không được mặc định đi xuyên Function: giới hạn payload Function cần đối chiếu theo tài liệu Vercel. Yến triển khai tải trực tiếp vào kho tệp với quyền/kiểm tra phù hợp; không đổi giới hạn sản phẩm hoặc chọn nhà cung cấp mới chỉ để hoàn thành đợt cấu hình này.

## Thiết lập một lần và cập nhật sau đó

1. Huy kết nối repository, chọn `main` làm Production; kiểm tra quyền kết nối GitHub/Vercel.
2. Dùng Root Directory gốc; hai builder và thứ tự route do `vercel.json` quyết định. Không ghi đè Output Directory sang `backend/` hoặc `public/` trong Dashboard. Builder tài nguyên tĩnh chạy `npm run build` và xuất `public/`; builder Node đóng gói `app.js`. Node.js cố định 24.x trong hai package.json và khớp `.nvmrc`. Với cấu hình `builds`, Vercel có thể báo các thiết lập Build trong Dashboard không được áp dụng; cấu hình builder trong Git là căn cứ.
3. Điền biến SQL, kho file, email, auth và VNPay trong môi trường phù hợp. SQL theo mục Azure trong [backend/README.md](../../backend/README.md#kết-nối-azure-sql-dùng-chung). Secret không vào Git. Preview không mặc định dùng chung dữ liệu Production. Kết nối từ laptop thành công chưa chứng minh Vercel truy cập được Azure: kiểm tra chính sách firewall cho nguồn kết nối Vercel; không dùng IP laptop thay IP đầu ra Vercel và không tự mở toàn Internet hay bật gói mạng có phí.
4. Kiểm tra HTTPS, health/readiness, tài nguyên tĩnh và API. `ready` thành công chỉ chứng minh kết nối SQL, không chứng minh schema/seed hoặc nghiệp vụ đã đủ.
5. Bàn URL ổn định cho VNPay return/IPN và QR. Kiểm tra callback đến đúng môi trường; quyền xem Preview không được vô tình chặn callback dùng để thử.
6. Nhánh chức năng → PR → kiểm tra Preview/kiểm tra module → review → merge `main`. Theo cấu hình Git mặc định, Vercel tạo deployment mới; chỉ ghi website cập nhật sau khi deployment thành công và kiểm tra nhanh đúng commit.
7. `package.json` khai báo thư viện/lệnh; không sửa tệp này mỗi lần merge để kích hoạt deployment. `vercel.json` chỉ tạo khi phương án cấu hình thực tế cần; không thêm cấu hình phỏng đoán.
8. Script SQL áp dụng theo phiên bản và quyền riêng; không tự chạy seed hoặc migration phá dữ liệu trong mỗi build. Sao lưu trước thay đổi có ảnh hưởng. Rollback code không tự rollback SQL hoặc file.

## Bàn giao

Các mốc kế hoạch: ngày 04 môi trường nền; ngày 09 bản chung từ module 08; ngày 12 bản ứng viên từ patch 11; nghiệm thu ngày 13. Có thể dùng cùng dự án/URL Production ngay từ lần triển khai đầu, rồi cập nhật qua các giai đoạn; việc có hosting không thay việc tích hợp và nghiệm thu chức năng. Mốc thực tế ghi đúng ngày hoàn thành, không hồi tố.

Ghi URL, commit, phiên bản SQL, kho file, phạm vi đã thử và lỗi ở [bảng phiên bản](phien-ban.md). Chưa có máy chủ SQL/kho file/email hoặc cấu hình thật thì ghi chặn, không tự chọn gói trả phí hay đưa credential lên repo.

Nguồn: [Git deployments](https://vercel.com/docs/git), [Express](https://vercel.com/docs/frameworks/backend/express), [Function runtimes](https://vercel.com/docs/functions/runtimes). Chỉ dẫn cần được đối chiếu khi thiết lập thực tế.
