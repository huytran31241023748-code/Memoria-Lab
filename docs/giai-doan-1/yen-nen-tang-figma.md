# Yến — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Bộ khung và cách chia lớp

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Cả nhóm**

Rà khung backend đã tạo, hoàn thiện README/config nếu cần. Xác nhận routes-validator-controller-service-model, lỗi chung và cách gắn module. Không tạo server riêng. Ghi phiên bản, cài/chạy/test và quy tắc cập nhật SQL.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 2. Figma chung và điều phối

**Loại: Cả hai** · **DL: 02/12** · **Bàn giao: Vanh, Quyên, cả nhóm**

Tạo một file Figma, cấp quyền, ghi link. Các page: 00 Quy chuẩn/thành phần; 01 Tài khoản; 02 Mua sắm; 03 Sáng tạo; 04 Quản trị. Trích nhận diện css/style.css, chung header/footer/nút/input/card/thông báo. Có thể dùng AI tạo nháp nhưng phải chỉnh theo dữ liệu và component chung.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 3. SQL, ERD và từ điển dữ liệu

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các chủ module**

Nhận đặc tả 02/12, hoàn thiện backend/database/create-tables.sql, seed.sql, docs/database/erd.drawio và tu-dien-du-lieu.md. Ghi PK/FK/kiểu/ràng buộc; đơn giữ bản riêng, một đơn nhiều lần payment. Bỏ chốt THROW trong SQL chỉ khi đã có chương trình thực và đã chạy thử DB trống.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 4. Kết nối và kiểm tra nền tảng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm**

Điền cấu hình riêng ngoài Git; chạy npm run db:check trên SQL thật. Ghi môi trường và kết quả trong README; thử tạo lại từ script. Phối hợp Huy kiểm tra hosting/email/file; thiếu dịch vụ ghi người xử lý.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 5. Figma tài khoản và Admin ưu tiên

**Loại: Cả hai** · **DL: 03/12** · **Bàn giao: Quang, Cường**

Đăng nhập/đăng ký/reset/profile/address; Admin layout/danh sách đơn/chi tiết thiết kế. Vanh/Quyên tự kiểm tra trước nộp 03; Yến rà tổng thể 04, họ sửa 05. Không đặt việc nhận cuối 03 và review hoàn tất cũng cuối 03.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 2.7.1–2.7.5 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

Phần Figma/sitemap: GitHub giữ link và phiên bản; báo cáo viết 2.5.4/3.1 theo đúng người và giai đoạn trong bảng mục lục. Hạn bản thiết kế không tự biến thành hạn hoàn thiện toàn bộ Chương 3.

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
