# Huy — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Đặc tả QR và trang kỷ niệm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vanh, Quyên, Quang, Cường**

Lập ba bảng: dữ liệu (mã trang/chủ sở hữu/thiết kế hoặc đơn/ảnh/lời nhắn/nhạc/trạng thái/link); quyền tạo-xem-sửa-tắt; vòng đời tạo-kích hoạt-hủy/lưu. Chỉ sản phẩm 7 dùng QR ở bản đầu. Tách nội dung chia sẻ khỏi ảnh nguồn/đơn/địa chỉ. Chính sách chưa rõ phải ghi câu hỏi, người quyết định và bên bị chặn.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 2. Nền tảng triển khai và dịch vụ cần dùng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Yến, Vũ Huy, cả nhóm**

Điền bảng dịch vụ, mục đích, khả năng chạy Node/SQL, tài khoản quản lý, chi phí dự kiến, tình trạng và việc còn thiếu. Không coi GitHub Pages là nơi chạy backend. Đối chiếu URL callback, quyền file và email; không đưa thông tin bí mật vào bảng.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. Các điểm đã thống nhất và thay đổi cần áp dụng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm**

Đối chiếu trường/mã giữa tám bản đặc tả. Ghi điểm lệch, quyết định, người sửa, phiên bản áp dụng và người nhận. Xác định baseline e2ed963ca242f269c519ff71d7534ad1d7145f9f cho phần phân tích hiện trạng. Cập nhật quy ước sau khi chủ nghiệp vụ xác nhận.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.2; 1.4; 2.6.6 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
