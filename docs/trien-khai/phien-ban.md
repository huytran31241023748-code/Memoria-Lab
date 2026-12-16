# Phiên bản triển khai — Huy

Môi trường hiện hành sử dụng Vercel cho frontend và Render cho backend. Tra [hướng dẫn triển khai](vercel.md). Bảng dưới là kế hoạch theo mốc. Kết quả xác minh nằm tại các ghi chép có ngày và nguồn.

| Mốc | URL | Commit ứng dụng | Phiên bản SQL | Dữ liệu thử | Nơi lưu file | Kiểm tra nhanh | Phần chưa sẵn sàng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Môi trường thử 04/12 | | | | | | | Chưa bàn giao |
| Tích hợp 09/12 | | | | | | | Chưa bàn giao |
| Kiểm tra 11/12 | | | | | | | Chưa bàn giao |
| Ứng viên 12/12 | | | | | | | Chưa bàn giao |
| Nghiệm thu 13/12 | | | | | | | Chưa bàn giao |

Không dùng URL localhost cho QR/demo ngoài máy. Cấu hình thật ở môi trường, không ghi vào bảng.
Ghi hướng dẫn backup/restore tại [sao-luu-khoi-phuc.md](sao-luu-khoi-phuc.md).
Trong báo cáo viết 3.11 theo môi trường thực và bằng chứng; chưa triển khai không ghi đã public backend.

## Bàn giao kết nối Azure SQL — 08/12/2026

| Hạng mục | Trạng thái và phạm vi xác nhận |
| --- | --- |
| Máy chủ và database | Huy đã thiết lập Azure SQL dùng chung tại Japan East: `memorialab-dev-huy-jp.database.windows.net`, database `MemoriaLab_Dev`. |
| Tài khoản ứng dụng | Đã tạo `memorialab_app` với quyền đọc/ghi dữ liệu đã cấp. Mật khẩu gửi riêng; thay đổi cấu trúc do Huy kiểm tra và áp dụng. |
| Kết nối thực tế | Huy đã kết nối bằng SSMS và cung cấp kết quả `npm.cmd run db:check` thành công từ backend trên máy phát triển trong cuộc trao đổi ngày 08/12. Đây là bằng chứng kết nối, không phải nghiệm thu schema hay chức năng thương mại. |
| Hướng dẫn thành viên | Xem mục [Kết nối Azure SQL dùng chung](../../backend/README.md#kết-nối-azure-sql-dùng-chung). Thành viên gửi IP mạng hiện tại để Huy cấp firewall và tự chạy kiểm tra; chưa có danh sách xác nhận đầy đủ từng người. |
| Bảng và dữ liệu thử | Chưa xác nhận bộ schema/seed đã chạy đầy đủ trên Azure. Script từng module tiếp tục được chủ module bàn giao, Huy kiểm tra quan hệ/thứ tự rồi công bố phần đã áp dụng. Không chạy các file mẫu đang chặn bằng `THROW` để coi như đã tạo bảng. |
| Vercel | Chưa có URL/commit và bằng chứng backend trên Vercel kết nối Azure được bàn giao trong bảng phiên bản. Không dùng kết quả kết nối từ máy phát triển để xác nhận đã triển khai website. |
| Báo cáo | Yến sử dụng bằng chứng kết nối để bổ sung 3.3.4; Huy tiếp tục 3.3.6 và phần triển khai 3.11 tại Google Docs. |

Bàn giao này chỉ cập nhật hướng dẫn và trạng thái đã được Huy xác nhận trong cuộc trao đổi; không chạy migration, thay đổi quyền Azure hoặc triển khai Vercel. Các mốc kế hoạch phía trên giữ nguyên, không ghi hồi tố đã hoàn thành.

## Cập nhật database dùng chung — 12/12/2026

Huy đã áp dụng và xác minh trên Azure SQL `MemoriaLab_Dev`: 007/008/012 (quy cách ảnh và mẫu), 010 (tiêu đề kỷ niệm), 011 (3 chỉ mục), 013 (liên hệ), wishlist-items và review-images. Kết quả cuối: 49 bảng dbo, 3 biểu phí approved (Z1/Z2/Z3 = 20.000/30.000/40.000đ, miễn phí từ 300.000đ sau voucher), cột memories.title 240 byte, ba bảng mới tồn tại. Chi tiết và thứ tự tại [sổ migration](../../backend/database/migrations/README.md). Đây là trạng thái SQL đã kiểm tra qua Azure Query editor, chưa phải xác nhận hoàn thành kiểm thử các luồng website.
