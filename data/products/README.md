# Quy cách sản phẩm Memoria Lab

Danh mục đối chiếu theo [API sản phẩm trên website](https://memorialab.vercel.app/api/products) và mã nguồn hiện hành. Số ảnh dưới đây là số ảnh của một thiết kế. Số bản in là số lần in lại thiết kế đó.

| Mã | Sản phẩm | Khổ in | Số ảnh | Luồng cá nhân hóa |
| --- | --- | --- | --- | --- |
| SP1 | Photostrip 1×3 – Hàn Quốc | 5 × 15 cm | 3 | Chụp qua Sáng tạo hoặc tải ảnh từ trang chi tiết rồi chỉnh trong Studio. Có lựa chọn giấy ảnh bóng hoặc giấy mỹ thuật nhám. |
| SP2 | Photostrip 1×4 – Vintage | 5 × 15 cm | 4 | Chụp qua Sáng tạo hoặc tải ảnh từ trang chi tiết rồi chỉnh trong Studio. |
| SP3 | Postcard 2×2 – Y2K | 10 × 15 cm | 4 | Chụp qua Sáng tạo hoặc tải ảnh từ trang chi tiết rồi chỉnh trong Studio theo bố cục 2 × 2. |
| SP4 | Khung tranh Desktop Custom | 10 × 15 cm | 1 | Tải một ảnh cho khung để bàn theo bố cục cố định. |
| SP5 | Thiệp kỷ niệm cá nhân hóa | A5 | 1 | Chụp qua Sáng tạo hoặc tải ảnh từ trang chi tiết rồi chỉnh trong Studio. Có tùy chọn thêm phong bì giấy kraft. |
| SP6 | Scrapbook để bàn | A5 | 3 | Tải ba ảnh vào mẫu một mặt, kèm đế trưng bày. |
| SP7 | Dải ảnh + QR Digital Keepsake | 5 × 15 cm | 3 | Tải ảnh theo bố cục dải ảnh. Trang kỷ niệm được quản lý sau thanh toán và ảnh chia sẻ được lưu riêng. |
| SP8 | Set quà combo Photostrip + Frame | Dải ảnh 5 × 15 cm và khung ảnh 10 × 15 cm | 3 + 1 | Tải ảnh theo hai thành phần. Một dòng hàng giữ hai thiết kế và hai tệp thành phẩm riêng. Có tùy chọn hộp quà giấy kraft. |

## Giá bản in và nguồn dữ liệu

- SP1, SP2, SP3, SP5 và SP7 tính giá bản đầu theo giá sản phẩm, cộng 30.000 đồng cho mỗi bản in thêm của cùng thiết kế. SP4, SP6 và SP8 tính đơn giá theo số bản.
- Giá đang bán, lựa chọn và khuyến mãi được đọc từ API sản phẩm. Backend tính lại giá và phụ phí khi đặt đơn. Các dòng đang giảm giá trực tiếp được loại khỏi phần tiền hàng xét voucher.
- [Chi tiết luồng mua và cá nhân hóa](../../docs/business-workflow.md) · [Yêu cầu hiện hành](../../REQUIREMENTS.md) · [Seed và migration](../../backend/database/migrations/README.md).
