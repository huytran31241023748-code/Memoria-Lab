# Vũ Huy — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Thanh toán

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Cường**

Tách phương thức của đơn và từng lần thanh toán. Bảng mã đơn/số tiền/mã tham chiếu/trạng thái/thời điểm/đối soát. Bảng thành công/thất bại/hủy/chậm/lặp ghi điều kiện và phản hồi; redirect trình duyệt không đủ xác nhận thu tiền.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 2. COD và đối soát

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Cường, Quang**

Đơn COD cá nhân hóa có thể sản xuất sau duyệt dù chưa thu. Ghi ai xác nhận tiền, tại mốc nào, căn cứ gì và xử lý giao thất bại. Không biến nhấn nút giao diện thành đã thu tiền nếu không có kiểm tra.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. Phí vận chuyển và giao hàng

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến, Cường**

Bảng vùng/điều kiện/mức phí/ngoại lệ; thiếu mức thực phải báo Huy để xử lý, không gửi bảng rỗng làm đầu vào. Ghi dữ liệu địa chỉ, vận đơn nếu dùng, người cập nhật/trạng thái/giao thất bại. Chưa yêu cầu tích hợp hãng vận chuyển bên ngoài.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 4. Màn hình và thông báo

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến**

Mỗi tình huống checkout/kết quả payment/giao hàng có thông tin, nút, lỗi và điểm đến. Admin cần thấy lần thanh toán, trạng thái thu COD và giao hàng thế nào.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 5. Cấu hình cần chuẩn bị

**Loại: GitHub** · **DL: 02–03/12** · **Bàn giao: Huy, Yến**

Ngày 02 liệt kê tài khoản Sandbox/biến cấu hình/return-IPN URL cần; ngày 03 ghi đã có/còn thiếu/ai xử lý. Không commit khóa thật. Giao dịch thật trên bản deploy kiểm tra sau khi có môi trường/đơn.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.5; 2.6.5 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
