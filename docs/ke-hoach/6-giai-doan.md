# Sáu giai đoạn hoàn thiện website

02–13/12/2026. Ngày 13 hoàn thành website và nghiệm thu; tổng hợp/dàn trang Word, slide có lịch riêng.
Trưởng nhóm xác nhận giai đoạn 1 đã thực hiện; giữ nguyên sản phẩm và ngày bàn giao thực tế. Các giai đoạn còn lại chỉ ghi hoàn thành khi có bằng chứng. Đọc [bổ sung kỹ thuật](../quyet-dinh-ky-thuat.md); không viết đè sản phẩm thành viên. Mỗi giai đoạn có đủ tám người.

| Giai đoạn | Thời gian | Đầu ra bắt buộc | Điều kiện để phần sau bắt đầu |
| --- | --- | --- | --- |
| [1. Chuẩn bị](giai-doan-1.md) | 02–03/12 | Đặc tả 02; SQL, cấu trúc và Figma ưu tiên 03 | Chủ module dùng đầu vào đã có phiên bản từ 04 |
| [2. Luồng cơ bản](giai-doan-2.md) | 04–05/12 | Auth/sản phẩm/file/email/thiết kế mẫu/giỏ/fee/voucher 04; COD 05 | Đơn 05 cho VNPay/Admin; tài nguyên 05 cho Studio 06 |
| [3. Module và nối từng phần](giai-doan-3.md) | 06–08/12 | Camera/Studio/API đơn/VNPay 06; duyệt, combo và cơ chế xuất 07; ghép/tải file 08 | Bản module 08 dùng tích hợp 09 |
| [4. Tích hợp](giai-doan-4.md) | 09–10/12 | Deploy Vercel chung 09; kiểm thử và mô tả chính 10 | Lỗi vòng 10 giao người sửa 11 |
| [5. Sửa và ứng viên](giai-doan-5.md) | 11–12/12 | Patch 11; ứng viên, backup/restore và đối chiếu 12 | Bản 12 dùng nghiệm thu 13 |
| [6. Nghiệm thu](giai-doan-6.md) | 13/12 | Tám phiếu trên đúng bản triển khai, lỗi chặn được xử lý/test lại | Tổng hợp Word cuối dựa kết quả đã nhận |

## Ràng buộc không được đảo thứ tự

- Đặc tả nghiệp vụ 02 → SQL 03 → API 04. Ví dụ tổng hợp Quyên 03 không chặn SQL cũng hạn 03.
- Giá Kim Anh + auth Quang + thiết kế Vanh + fee Vũ Huy + voucher Cường hạn 04 → COD Quyên 05.
- File/email Yến 04 → tài khoản/QR/email đơn các ngày sau. Huy cung cấp URL môi trường 04 cho Vũ Huy.
- Tài nguyên Cường 05 → Studio Vanh 06. Camera Kim Anh 06 → nối Studio 07.
- API đơn/Studio 06 → duyệt mẫu, combo/cơ chế xuất 07 → gửi bản sửa, tải đúng file và ghép Admin 08.
- Module 08 → deploy 09 → test chung 10 → patch 11 → ứng viên 12 → nghiệm thu 13.
- Figma ưu tiên tự kiểm tra 03 → Yến rà tổng thể 04 → sửa 05; không ép nhận và review xong cùng hạn 03.

Luồng nghiệp vụ: chọn sản phẩm → chụp/tải ảnh → Studio/lưu phiên bản → giỏ → đặt hàng/thanh toán →
Admin duyệt hoặc yêu cầu sửa/duyệt lại → xuất đúng file → sản xuất/giao/thu COD. QR gắn đúng sản phẩm 7 và bản thiết kế/đơn.

Patch 11 → bản ứng viên 12 → nghiệm thu 13; kiểm tra ngày 12 phải ghi rõ nhánh/phiên bản, không mặc định đã kiểm tra bản chỉ phát hành cuối 12.

GĐ4 mô tả Chương 3 phải dựa chức năng thực; GĐ5–6 cập nhật thay đổi. Chương 4 và Chương 5 không điền kết luận trước kết quả.
[Phân loại bàn giao](../ban-giao/README.md) · [Bảng mục lục báo cáo](../bao-cao/phan-cong-muc-luc.csv).

## Điều chỉnh 07/12

Huy quản lý cấu trúc CSDL và mục Word 3.3.6; Yến chuẩn bị mã kết nối mssql/pool, phụ trách upload/email, Figma và viết 3.3.4. Chủ module tự bàn script/dữ liệu thử, xem [quy trình](../../backend/database/migrations/README.md). Ngày cũ là mốc kế hoạch, phần chưa xong phải ghi trạng thái/hạn bù trước khi bên nhận tích hợp; không ghi hoàn thành hồi tố.

GĐ2: nền tương tác chung 04 → phản hồi cơ bản của chức năng đang xây 05. GĐ3: trang thông tin và bằng chứng 07 → Kim Anh viết 3.5.5–3.5.7 và hoàn thiện cửa hàng 08 → bản tích hợp 09. [Bảng giao diện](../website-refinement.md) chỉ rõ người code; tương tác Figma tự triển khai theo phân công, không bổ sung quota hiệu ứng.

### Làm rõ triển khai và kết nối thực tế

Huy trực tiếp đưa frontend/backend lên Vercel, thiết lập môi trường SQL Server dùng chung, quyền truy cập, cấu hình kết nối thực tế và biến môi trường; ghi commit/URL/kết quả thật. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và xử lý lỗi để Huy sử dụng; không làm thay hosting hoặc thiết lập kết nối SQL Server thực tế. Chủ module tự bàn code/SQL, biến cần dùng và cách kiểm tra. Không đưa secret lên GitHub.

Yến vẫn viết chính 3.3.4 về lớp kết nối, nhận bằng chứng cấu hình thực tế từ Huy ngày 04 để bổ sung ngày 05; Huy viết triển khai tại 3.11 và migration tại 3.3.6. Người viết báo cáo không đồng nghĩa người làm toàn bộ hạ tầng.
