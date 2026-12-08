# Phân biệt GitHub, Báo cáo và Cả hai

| Loại | Nộp ở đâu | Thế nào mới đủ |
| --- | --- | --- |
| **GitHub** | Đúng tệp/thư mục; tài liệu thuần nội dung trên `main`, mã/cấu hình/SQL/test qua nhánh chức năng và PR | Có mã/dữ liệu/hướng dẫn thực dùng được, phiên bản, người nhận, cách kiểm tra; không chỉ có tên file |
| **Báo cáo** | Đúng mục trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit) | Có nội dung viết, phân tích, bảng/sơ đồ/chú thích theo mục; link GitHub không thay nội dung này |
| **Cả hai** | Có sản phẩm/bằng chứng trên GitHub **và** phần trình bày tương ứng trong báo cáo | Hai bên đối chiếu cùng phiên bản; nêu cách làm, dữ liệu, kết quả thật và giới hạn |

## Ví dụ cụ thể

| Đầu việc | Loại | GitHub | Báo cáo |
| --- | --- | --- | --- |
| Dựng lệnh npm/cấu hình/module ban đầu | GitHub | `package.json`, `backend/`, hướng dẫn chạy | Chỉ dùng làm đầu vào; chưa được coi đã viết 3.2 |
| Viết lý do, mục tiêu, đối tượng/phạm vi/phương pháp | Báo cáo | Không bắt buộc tạo file Word hay chép bài viết vào repository | 1.1–1.5 theo người trong bảng mục lục |
| ERD và thiết kế dữ liệu | Cả hai | `docs/database/`, SQL trong backend | Giải thích quan hệ, ràng buộc, kết nối tại 2.7/3.3 theo giai đoạn |
| Figma | Cả hai | Link/frame, phiên bản và ảnh đối chiếu trong `docs/ui-design.md` | Phần 3.1 do Yến/Vanh/Quyên viết đúng phạm vi |
| Xây giỏ/đơn | Cả hai | Module cart/orders và ca kiểm tra | Quyên viết 3.8; phân tích baseline 2.3 riêng, không nhầm hiện trạng |
| Kiểm thử, sửa, nghiệm thu | Cả hai | CSV/test/evidence/phiếu, commit và bản triển khai | Chương 4 trình bày thực tế, lỗi, sửa/test lại, giới hạn |
| Tổng kết sau nghiệm thu | Báo cáo | Kết quả nguồn đã nằm ở phiếu/test | 5.1 Huy; 5.2 Quang; 5.3 Cường |

## Khi bàn giao

Ghi tên sản phẩm; loại; link tệp/PR/commit; link mục báo cáo nếu có; người nhận; DL từng sản phẩm;
đầu vào/đầu ra và cách sử dụng; đã kiểm tra gì; còn thiếu gì. Tài liệu thuần nội dung gửi link tệp/commit trên `main`; thay đổi mã gửi link PR/Issue trong phạm vi nhóm được giao.
Chưa có username GitHub của thành viên thì không tự gán người lạ hoặc dùng tên gần giống.

Mỗi giai đoạn có cột GitHub và Báo cáo riêng. [CSV 230 mục](../bao-cao/phan-cong-muc-luc.csv) chỉ là phân công viết,
không chứng minh Word đã đủ. Bài viết nằm trong tài liệu nhóm; thư mục `docs/bao-cao/` không thay cho bài viết.

## Chia nhỏ theo trách nhiệm

Xem [bản đồ từng file](../architecture/file-map.md). Điểm nối module/trang chỉ lắp các phần; xử lý nằm trong thư mục con theo chức năng. Giao diện sản phẩm/giỏ hiện có đã được tách thật; Studio/Admin và nghiệp vụ mới vẫn cần triển khai theo phân công. Mỗi đầu việc tiếp tục phân biệt GitHub, Báo cáo và Cả hai.

## CSDL và giao diện từ GĐ2

- GitHub: script riêng theo module trong backend/database/migrations/, API đúng phần module tại docs/api/README.md; Huy điều phối cấu trúc và merge phần chung.
- Word: Huy tiếp nhận 3.3.6, Yến giữ 3.3.4. Quang code giới thiệu, Vũ Huy code liên hệ/hướng dẫn; hai người bàn bằng chứng 07/12 cho Kim Anh viết 3.5.5–3.5.7 ngày 08. Không viết bản Word trùng.
- Code giao diện/hiệu ứng, PR, người nhận và hạn theo [bảng website](../website-refinement.md). Tệp ghi dự kiến không phải sản phẩm đã hoàn thành.

### Làm rõ triển khai và kết nối thực tế

Huy trực tiếp đưa frontend/backend lên Vercel, thiết lập môi trường SQL Server dùng chung, quyền truy cập, cấu hình kết nối thực tế và biến môi trường; ghi commit/URL/kết quả thật. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và xử lý lỗi để Huy sử dụng; không làm thay hosting hoặc thiết lập kết nối SQL Server thực tế. Chủ module tự bàn code/SQL, biến cần dùng và cách kiểm tra. Không đưa secret lên GitHub.

Yến vẫn viết chính 3.3.4 về lớp kết nối, nhận bằng chứng cấu hình thực tế từ Huy ngày 04 để bổ sung ngày 05; Huy viết triển khai tại 3.11 và migration tại 3.3.6. Người viết báo cáo không đồng nghĩa người làm toàn bộ hạ tầng.

Trao đổi/đầu vào làm việc ghi trong Docs; kết quả kỹ thuật tại docs/kiem-thu/ket-qua.csv, lỗi/test lại tại docs/kiem-thu/loi-va-kiem-tra-lai.csv, test tự động tại vị trí kiểm thử hiện có. Chương 4 vẫn cần nội dung diễn giải đúng người viết. Huy cập nhật ERD tại docs/database/erd.drawio và từ điển tại docs/database/tu-dien-du-lieu.md. Chủ module bàn ví dụ model/truy vấn ngày 07 cho Yến viết 3.3.5 ngày 08, không giao Yến viết lại model toàn nhóm.
