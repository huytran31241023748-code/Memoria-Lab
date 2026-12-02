# Quang — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Dữ liệu tài khoản và địa chỉ

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến và các chủ module**

Tách bảng tài khoản, địa chỉ, yêu cầu khôi phục. Ghi email duy nhất, trường được sửa, trường trả về client, token dùng một lần và thời hạn cần chốt. Password chỉ lưu băm, không trả hash/token bí mật về các API danh sách.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 2. Quy tắc tài khoản và đánh giá

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Kim Anh, Yến, Cường**

Ghi điều kiện đăng ký/đổi/khôi phục, điều kiện đã mua/đơn hoàn thành để đánh giá; thang điểm/số lần sửa còn cần chốt phải đánh dấu. Không tự đặt quy tắc số liệu khi chưa thống nhất.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. Ma trận quyền

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Tất cả chủ module**

Bảng thao tác × khách/khách đã đăng nhập/Admin/người quét QR. Với thiết kế, giỏ, đơn, file in ghi điều kiện sở hữu và trạng thái, không chỉ có/không. Thử thay ID để xem dữ liệu người khác phải bị từ chối ở server.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 4. Yêu cầu giao diện và tiếp tục thao tác sau đăng nhập

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Vanh**

Mỗi màn hình có trường, nút, lỗi và điểm đến. Ghi cách giữ thiết kế/giỏ khi phải đăng nhập; không bỏ mất ảnh đang làm. Ghi màn hình hết phiên và khôi phục mật khẩu.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 5. Cách gắn kiểm tra đăng nhập và quyền

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các thành viên backend**

Hoàn thiện middleware chung trong backend/src/middlewares theo nền Yến. Ghi cách session/xác thực tạo req.user, ví dụ route dùng middleware và ba ca chưa đăng nhập/sai quyền/đúng quyền. Bộ khung hiện chỉ là chốt chặn, chưa phải đăng nhập SQL hoàn chỉnh.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.3; 2.5.1–2.5.3; 2.5.5; khung 4.2 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
