# Quyết định kỹ thuật và bàn giao dùng chung

> Bảng phía dưới lưu quyết định và điểm nối theo giai đoạn lập kế hoạch. Dùng [đặc tả hiện hành](../REQUIREMENTS.md), [hướng dẫn triển khai](trien-khai/vercel.md) và [Change Log](../CHANGELOG.md) làm căn cứ cho các quyết định đã cập nhật.

Căn cứ: quyết định của trưởng nhóm và thẻ GĐ1/GĐ2 đã cập nhật trong Docs ngày 07/12. Đây là phần bổ sung hướng dẫn; không thay kết quả đã ghi trong tệp thành viên, không xác nhận tính năng hoặc schema đã nghiệm thu.

## Công nghệ đã thống nhất

| Phần | Quyết định | Chủ phần việc |
| --- | --- | --- |
| Frontend | HTML/CSS/JavaScript | Chủ giao diện |
| Backend | Node.js/Express; dùng một ứng dụng chung | Yến và chủ module |
| Cơ sở dữ liệu | SQL Server; SSMS quản trị | Huy quản lý cấu trúc; chủ module tự làm SQL; Yến chuẩn bị mã kết nối mssql |
| Studio | Konva.js; giữ kết quả prototype cũ đúng lịch sử | Vanh |
| Thiết kế | Figma chung, Yến điều phối | Yến/Quyên/Vanh |
| Ứng dụng triển khai | Vercel, GitHub `main` làm Production | Huy |
| Dữ liệu/file | SQL Server và kho file bền vững bên ngoài runtime; nhà cung cấp và quyền truy cập ghi trong môi trường riêng | Yến/Huy |

`mssql` là thư viện truy cập SQL Server, SSMS là công cụ quản trị; chúng không thay thế nhau. Không đưa Sequelize/SQLite thành lớp dữ liệu thứ hai. Thư viện đã chọn không có nghĩa mọi module đã áp dụng xong. Không đổi prototype cũ để làm sai lịch sử thử nghiệm.

## Bảo toàn sản phẩm đã bàn giao

- Giữ nguyên mã, SQL, prototype, ảnh và tám tệp trong `docs/giai-doan-1/` đã có người phụ trách. Không thay ghi nhận thử thực tế bằng nội dung mẫu.
- Trưởng nhóm xác nhận GĐ1 đã thực hiện. Việc xác nhận này không tự chứng minh script đang nằm trên GitHub đã có đầy đủ. Trong bản kiểm tra ngày 07/12, `create-tables.sql` và `seed.sql` vẫn có chốt `THROW`; readiness chỉ kiểm tra kết nối.
- Yến bàn bản SQL/ERD/từ điển đã làm cho Huy tiếp nhận; chủ module cung cấp phần còn thiếu bằng PR, kèm cách chạy DB trống và kết quả thật. Không xóa `THROW` để biến kiểm tra chưa thực hiện thành thành công; không ghi đè DB đang có dữ liệu.
- Bảng CSV ghi vị trí viết, không thay nội dung Word. Theo điều chỉnh 07/12, Huy tiếp nhận 3.3.6 từ Yến; Yến giữ 3.3.4. Các mục khác giữ người viết chính; Quang/Vũ Huy bàn code trang thông tin cho Kim Anh viết 3.5.5–3.5.7.

## Quy cách sản phẩm để đối chiếu

| ID | Sản phẩm | Quy cách đối chiếu |
| --- | --- | --- |
| 1 | Photostrip 1×3 – Hàn Quốc | 5×15 cm, ba ảnh, không QR |
| 2 | Photostrip 1×4 – Vintage | 5×15 cm, bốn ảnh |
| 3 | Postcard 2×2 – Y2K | 10×15 cm, bốn ảnh |
| 4 | Khung tranh Desktop Custom | Ảnh 10×15 cm |
| 5 | Thiệp kỷ niệm cá nhân hóa | A5, phẳng một mặt |
| 6 | Scrapbook để bàn | A5 một mặt, kèm đế |
| 7 | Dải ảnh + QR Digital Keepsake | Dải ảnh 5×15 cm, QR dẫn trang kỷ niệm |
| 8 | Combo Photostrip + Frame | Photostrip 5×15 và ảnh trong khung 10×15; hai thiết kế riêng |

Danh mục trên đối chiếu danh mục bán hàng và phạm vi đã thống nhất; không phải thay đổi ID hay thêm sản phẩm. Bảng Studio trong tệp Vanh hiện có chỗ đảo số ô ID 1/2 và khác loại/khổ ID 3–7; không dùng các giá trị lệch này để chốt schema/template. Giữ tệp gốc làm dấu vết bàn giao, chủ phần việc cung cấp bản đối chiếu trước khi phần phụ thuộc dùng tiếp. `js/products.js` còn QR ở ID 1 thuộc danh sách A–B trưởng nhóm tự xử lý; đợt đồng bộ này không sửa giao diện/dữ liệu đó.

Giá/phụ thu, giới hạn ảnh, DPI/QR, thời hạn lưu, voucher, phí và hủy/hoàn phải có quyết định hoặc nhãn dữ liệu thử. Ví dụ có số không mặc nhiên là chính sách đã duyệt; không tự chọn giá trị mới từ phần đề xuất của thành viên.

## Trách nhiệm và điểm nối

| Điểm nối | Người cung cấp | Người dùng và yêu cầu |
| --- | --- | --- |
| Tài khoản/phiên/quyền | Quang | Backend nhận danh tính đã xác thực; không tin mã khách client tự khai |
| Sản phẩm/lựa chọn/giá | Kim Anh | Vanh/Quyên/Cường dùng cùng ID và giá do server tra lại |
| Upload từ chi tiết sản phẩm → Studio | Kim Anh làm giao diện sản phẩm; Vanh sở hữu Studio và chốt hợp đồng tiếp nhận | Giữ đúng sản phẩm, lựa chọn, mẫu/bố cục đã hỗ trợ, tham chiếu file và thứ tự ảnh, nguồn upload từ trang sản phẩm, ngữ cảnh dòng giỏ khi chỉnh sửa. Tên trường/đường dẫn phải thống nhất với API và code Vanh đang triển khai; chưa tự đặt payload hoặc session key. Photobooth thuộc Vanh. |
| Studio → giỏ | Vanh | Quyên nhận thiết kế/phiên bản/preview và cấu hình; combo có hai tham chiếu thành phần |
| Tổng tiền và đơn | Quyên | Nhận giá, voucher, phí từ chủ module; tạo đơn/snapshot/voucher trong giao dịch nhất quán |
| Thiết kế theo đơn | Vanh/Quyên | Đơn giữ bản độc lập; sửa giỏ/template không thay bản đã đặt |
| Gửi bản sửa | Quyên | Mở đúng bản cần sửa, tạo phiên bản mới và yêu cầu duyệt lại |
| Duyệt/yêu cầu sửa | Cường | Đọc phiên bản Vanh; gọi service trạng thái đơn của Quyên; lưu lý do, người và thời điểm |
| Xuất PNG/quyền tải | Vanh/Cường | Vanh xuất theo phiên bản; Cường kiểm tra đúng đơn và bản đã duyệt trước tải; không tự duyệt khi xuất |
| Voucher | Cường | Quyên gọi hàm giữ/trừ/hoàn lượt trong transaction chung, xử lý lặp và rollback |
| Payment/shipping | Vũ Huy | VNPay được backend xác minh; COD không tự thành đã thu khi đặt, duyệt hoặc giao |
| QR | Huy | Chỉ nội dung được phép chia sẻ, không mở dữ liệu đơn hoặc ảnh nguồn riêng tư |
| Upload/email | Yến | Mã file, metadata, quyền và lỗi nhất quán; thư lỗi không xóa đơn hợp lệ |

Từ điển SQL/API phải ánh xạ tên trường logic sang tên vật lý; không tự tạo nhiều bộ tên hoặc endpoint khác nhau. `docs/api/README.md` mô tả route hiện có. Bảng Admin trong tệp Cường có chỗ ghi Vanh cung cấp duyệt và Quang cung cấp review: phân biệt Vanh cung cấp thiết kế, Cường giữ duyệt, Kim Anh giữ API review; Quang cung cấp quyền và dữ liệu tài khoản.

## Mốc phụ thuộc

| Đầu ra | Hạn giao | Phần dùng tiếp |
| --- | --- | --- |
| Đặc tả trường, quyền và điểm nối | 02/12 | SQL/ERD/hợp đồng chung 03/12 |
| SQL và hợp đồng đã có phiên bản | 03/12 | Module độc lập 04/12 |
| Auth, sản phẩm/giá, mẫu thiết kế, voucher, phí, upload/email, transaction | 04/12 | Kết nối COD/file/reset/QR 05/12 |
| Sitemap và nhận xét hiện trạng | 03/12 | Quang bổ sung 2.5.5 và 2.4.2 ngày 05/12 |
| Địa chỉ và bộ tài nguyên thực | 05/12 | Kết nối địa chỉ/Studio từ 06/12 |
| Camera, API thiết kế, API đơn, VNPay, hợp đồng QR và dữ liệu thử | 06/12 | Nối ngày 07; duyệt mẫu ngày 07 |
| Combo/cơ chế xuất, duyệt, API lịch sử/review/mua kèm/payment-shipping | 07/12 | UI/bản sửa/tải file/ghép Admin 08/12 |
| Module cuối giai đoạn 3 | 08/12 | Tích hợp Vercel 09/12, test chung 10/12 |
| Lỗi và bằng chứng vòng đầu | 10/12 | Patch 11/12, ứng viên 12/12, nghiệm thu 13/12 |
| Phiếu nghiệm thu của từng người | 13/12 | Phần tổng hợp báo cáo sau khi nhận đủ |

Không dùng bản cuối cùng cùng ngày làm đầu vào bắt buộc cho người nhận. Các module hạn 04 có thể thử độc lập trên dữ liệu giai đoạn 1; luồng thật nối ngày 05. Nếu đầu vào còn thiếu, ghi chặn và người cung cấp; không lùi ngày ghi nhận hoặc tự báo hoàn thành. Các mốc đã qua là kế hoạch gốc, không phải yêu cầu nộp lại sản phẩm đã xong.

## Điều chỉnh trách nhiệm từ giai đoạn 2

Huy tiếp nhận quản lý cấu trúc CSDL; mỗi chủ module tự viết script và dữ liệu thử, không dồn cho Cường hoặc Yến. Yến chuẩn bị mã kết nối, phụ trách upload/email và Figma. [Quy trình SQL](../backend/database/migrations/README.md) quy định đầu ra và phụ thuộc; [giao diện website](website-refinement.md) phân người code, hiệu ứng và mốc riêng. Các file đã hoàn thành không phải viết lại.

### Làm rõ triển khai và kết nối thực tế

Huy trực tiếp đưa frontend/backend lên Vercel, thiết lập môi trường SQL Server dùng chung, quyền truy cập, cấu hình kết nối thực tế và biến môi trường; ghi commit/URL/kết quả thật. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và xử lý lỗi để Huy sử dụng; không làm thay hosting hoặc thiết lập kết nối SQL Server thực tế. Chủ module tự bàn code/SQL, biến cần dùng và cách kiểm tra. Không đưa secret lên GitHub.

Yến vẫn viết chính 3.3.4 về lớp kết nối, nhận bằng chứng cấu hình thực tế từ Huy ngày 04 để bổ sung ngày 05; Huy viết triển khai tại 3.11 và migration tại 3.3.6. Người viết báo cáo không đồng nghĩa người làm toàn bộ hạ tầng.
