# Memoria Lab

Website quà tặng cá nhân hóa: HTML/CSS/JavaScript, Node.js/Express, SQL Server qua `mssql`; SSMS quản trị CSDL; Studio dùng Konva.js. Ứng dụng triển khai trên Vercel.

[Mục lục chính thức](docs/report-outline.md) · [Quyết định kỹ thuật và bàn giao](docs/quyet-dinh-ky-thuat.md) · [Hướng dẫn Vercel](docs/trien-khai/vercel.md).

## Bắt đầu làm việc

1. Đọc [sáu giai đoạn](docs/ke-hoach/6-giai-doan.md) và mở đúng giai đoạn đang làm.
2. Xem [bản đồ file](docs/architecture/file-map.md), [phân loại GitHub/Báo cáo/Cả hai](docs/ban-giao/README.md).
3. Giai đoạn 1: mở [tệp đặc tả của người phụ trách](docs/giai-doan-1/README.md), điền đúng mục và gửi link PR/commit cho người nhận.
4. Tạo nhánh **theo chức năng hoặc nội dung sửa**, ví dụ `feature/account-auth`, `fix/order-total`, `docs/product-specification`.
5. Làm trên nhánh → kiểm tra → mở PR vào `main` → review/merge → xác nhận bản tích hợp.

## Chạy và kiểm tra

Node.js 24 trở lên. Chạy tại gốc repository:

```sh
npm ci
npm start
```

Mở `http://localhost:3000`. Sao chép `backend/.env.example` thành `backend/.env` nếu cần cấu hình SQL.
`npm run check` kiểm tra cấu trúc/cú pháp; `npm test` kiểm tra nền tảng; `npm run db:check` thử SQL thật.
[Hướng dẫn backend](backend/README.md) giải thích cấu hình, SSMS, từng lớp và giới hạn.

## Hiện trạng

- Giữ nguyên bản giao diện tĩnh hiện có: trang chủ, sản phẩm/chi tiết, giỏ localStorage, giới thiệu và liên hệ.
- Có bộ khung backend, kết nối SQL theo cấu hình, health/readiness và chỗ triển khai từng module.
- **Chưa có backend nghiệp vụ hoàn chỉnh, schema/seed đã nghiệm thu, Studio hoặc thanh toán hoạt động.**
  API chưa làm trả 501; API riêng tư trả 401 khi chưa xác thực. Các tệp đặc tả là mẫu cần chủ phần việc hoàn thiện.
- GitHub Pages chỉ xem [giao diện tĩnh](https://huytran31241023748-code.github.io/Memoria-Lab/), không chạy Node.js/SQL Server.
  Nền tảng triển khai đã chọn là Vercel; máy chủ SQL Server, kho file và email cần cấu hình thực tế theo [hướng dẫn](docs/trien-khai/vercel.md). Đây là lựa chọn triển khai, chưa xác nhận đã có backend public.

## Cấu trúc chính

| Đường dẫn | Vai trò |
| --- | --- |
| HTML gốc, `css/`, `js/`, `images/` | Giao diện và tài nguyên đã có; không chuyển chỗ làm hỏng liên kết |
| `js/core/`, `js/components/`, `js/pages/` | API client và nơi tách phần giao diện tiếp theo |
| `backend/src/` | Config, middleware, routes, validators, controllers, services, models |
| `backend/database/` | Chương trình tạo bảng/seed và migration do Yến quản lý |
| `assets/studio/` | Tài nguyên công khai đã kiểm tra nguồn; không chứa ảnh khách |
| `docs/giai-doan-1/` | Mẫu đặc tả và đầu vào của tám thành viên |
| `docs/ke-hoach/` | Phân công sáu giai đoạn, mốc phụ thuộc và danh mục bàn giao |
| `docs/bao-cao/` | Hướng dẫn và bảng đối chiếu mục lục; **không thay nội dung Word** |
| `docs/kiem-thu/`, `docs/minh-chung/` | Kế hoạch, ca thử, lỗi và bằng chứng thực tế |
| `docs/trien-khai/` | Môi trường, bản triển khai, backup/restore và nghiệm thu |

Nội dung báo cáo viết trực tiếp vào [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit) theo mục được giao.
Xem [bảng 230 mục báo cáo](docs/bao-cao/phan-cong-muc-luc.csv) để biết người viết, đầu vào và thời điểm.
Viết mã hoặc đưa hình lên GitHub chưa hoàn thành nghĩa vụ viết báo cáo.

[Quy ước](docs/QUY_UOC_DU_AN.md) · [Cộng tác](CONTRIBUTING.md) · [Phân công](PROJECT_PLAN.md) ·
[Yêu cầu](REQUIREMENTS.md) · [Nhật ký AI](AI_USAGE_LOG.md) · [Nhật ký tích hợp](INTEGRATION_LOG.md)

## Chia nhỏ theo trách nhiệm

Xem [bản đồ từng file](docs/architecture/file-map.md). Điểm nối module/trang chỉ lắp các phần; xử lý nằm trong thư mục con theo chức năng. Giao diện sản phẩm/giỏ hiện có đã được tách thật; Studio/Admin và nghiệp vụ mới vẫn cần triển khai theo phân công. Mỗi đầu việc tiếp tục phân biệt GitHub, Báo cáo và Cả hai.

## Trách nhiệm cập nhật ngày 07/12

Huy điều phối cấu trúc CSDL và thứ tự script; chủ module tự làm SQL, Yến chuẩn bị mã kết nối/pool và phụ trách file/email. [Quy trình CSDL](backend/database/migrations/README.md) · [Trang website, hiệu ứng và người bàn giao](docs/website-refinement.md). Word 3.3.6 do Huy tiếp nhận; 3.3.4 giữ Yến. Đây là phân công cập nhật, không phải xác nhận chức năng đã hoàn thành.

### Làm rõ triển khai và kết nối thực tế

Huy trực tiếp đưa frontend/backend lên Vercel, thiết lập môi trường SQL Server dùng chung, quyền truy cập, cấu hình kết nối thực tế và biến môi trường; ghi commit/URL/kết quả thật. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và xử lý lỗi để Huy sử dụng; không làm thay hosting hoặc thiết lập kết nối SQL Server thực tế. Chủ module tự bàn code/SQL, biến cần dùng và cách kiểm tra. Không đưa secret lên GitHub.

Yến vẫn viết chính 3.3.4 về lớp kết nối, nhận bằng chứng cấu hình thực tế từ Huy ngày 04 để bổ sung ngày 05; Huy viết triển khai tại 3.11 và migration tại 3.3.6. Người viết báo cáo không đồng nghĩa người làm toàn bộ hạ tầng.
