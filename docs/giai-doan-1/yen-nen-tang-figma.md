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

Tạo project Figma chung gồm 5 page: 00 Quy chuẩn; 01 Tài khoản; 02 Mua sắm; 03 Sáng tạo; 04 Quản trị. Trích xuất màu sắc, font chữ từ `css/style.css`, xây dựng Design System với bảng màu, typography, icon và các Component dùng chung. Cấp quyền truy cập để thành viên sử dụng quy chuẩn và thiết kế theo page được phân công.

**Kết quả cần điền:**

- **Link Figma:** [Memoria Lab – Figma](https://www.figma.com/files/team/1711628083346268698/folder/706614131?fuid=1549003121738801622)
- **Kết quả:** Đã tạo project gồm 5 page; trang Quy chuẩn có bảng màu, font chữ, icon, Button và Product Card. Các Component đã xuất hiện trong tab Assets và có thể tái sử dụng.
- **Lưu ý:** Thành viên tiếp tục hoàn thiện page được phân công. Khi thay đổi Component dùng chung, cần trao đổi với Yến để đảm bảo thống nhất giao diện.
## 3. SQL, ERD và từ điển dữ liệu

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các chủ module**

Nhận đặc tả 02/12, hoàn thiện backend/database/create-tables.sql, seed.sql, docs/database/erd.drawio và tu-dien-du-lieu.md. Ghi PK/FK/kiểu/ràng buộc; đơn giữ bản riêng, một đơn nhiều lần payment. Bỏ chốt THROW trong SQL chỉ khi đã có chương trình thực và đã chạy thử DB trống.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## 4. Kết nối và kiểm tra nền tảng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm**

Cài đặt và kiểm tra Node.js v26.13.1, npm v11.20.0, Git v2.51.0; sử dụng VS Code chạy source code, `npm run check` và `npm test`. Kiểm tra SQL Server Express, cấu hình TCP/IP, SQL Server Authentication và kết nối bằng SSMS. Cấu hình `.env` riêng, chạy `npm run db:check` để kiểm tra kết nối backend. Thử tạo database phát triển và xác định phương án kết nối chung cho nhóm.

**Kết quả cần điền:**

| Nội dung | Kết quả thực tế |
|---|---|
| Công cụ và phiên bản | Node.js v26.13.1, npm v11.20.0, Git v2.51.0; sử dụng VS Code và SSMS |
| Kiểm tra source code | `npm run check` thành công; `npm test` đạt 31/31 test |
| Kiểm tra SQL Server | Dịch vụ SQL Server (SQLEXPRESS) hoạt động; TCP/IP bật, sử dụng cổng 1433 |
| Kết nối SSMS | Kết nối thành công đến `tcp:localhost,1433` bằng SQL Server Authentication. Truy vấn xác nhận tài khoản `memoria_dev`, giao thức TCP và cổng 1433 |
| Kết nối backend | `npm run db:check` thành công sau khi cấu hình `SQL_TRUST_SERVER_CERTIFICATE=true` cho môi trường local |
| Tạo database | Đã tạo database `MemoriaLab_Dev` thành công trên SQL Server local |
| Cấu hình môi trường | File `.env` đã cấu hình đầy đủ thông tin kết nối, không đưa lên GitHub |
| Phương án làm việc nhóm | Database local không tự chia sẻ khi tải code. Đề xuất triển khai SQL Server trên máy chủ chung để các thành viên cùng kết nối database |
| Phần còn thiếu | Kiểm tra phương án hosting, email và lưu trữ file; phối hợp Huy nếu cần triển khai các dịch vụ này |

**Lưu ý khi thực hiện:**

- **Thiết lập SSMS:** SQL Server cần được cài đặt và dịch vụ `SQL Server (SQLEXPRESS)` phải ở trạng thái Running. Khi kết nối bằng SQL Server Authentication, cần bật chế độ Mixed Mode và sử dụng đúng tài khoản đăng nhập.
- **Địa chỉ kết nối:** Đã kết nối thành công bằng `tcp:localhost,1433`. Cần bật TCP/IP và cấu hình cổng 1433 trong SQL Server Configuration Manager. Nếu kết nối bằng `localhost` không thành công, thử `tcp:localhost,1433`.
- **Xác thực tài khoản:** Windows Authentication và SQL Server Authentication là hai phương thức khác nhau. Khi kiểm tra tài khoản `memoria_dev`, cần chọn SQL Server Authentication để xác nhận đúng tài khoản.
- **Cấu hình backend:** File `.env` phải được tạo từ cấu hình mẫu và điền thông tin SQL Server tương ứng với máy cá nhân. Đối với môi trường local, đã sử dụng `SQL_TRUST_SERVER_CERTIFICATE=true` để xử lý vấn đề chứng chỉ khi kết nối.
- **Quyền database:** Khi tạo database bằng tài khoản SQL riêng, cần đảm bảo tài khoản có quyền tạo database. Database `MemoriaLab_Dev` đã được tạo thành công sau quá trình thiết lập.
- **Làm việc nhóm:** SSMS chỉ là công cụ quản lý SQL Server, không phải nơi lưu trữ database dùng chung. Database hiện tại nằm trên máy local; nếu muốn cả nhóm cùng truy cập dữ liệu, cần thiết lập SQL Server trên máy chủ chung và cấp quyền kết nối cho từng thành viên.
- **Bảo mật:** Không đưa file `.env`, mật khẩu SQL Server hoặc thông tin kết nối nhạy cảm lên GitHub.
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
