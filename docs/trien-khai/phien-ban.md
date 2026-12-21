# Nhật ký triển khai Memoria Lab

Frontend chạy trên [Vercel](https://memorialab.vercel.app/), API chạy trên [Render](https://memoria-lab.onrender.com/api/health) và dữ liệu dùng chung nằm trên Azure SQL. Cloudflare R2 phục vụ tệp riêng tư và Brevo phục vụ email. Xem [hướng dẫn triển khai](vercel.md) để tra cấu hình từng dịch vụ.

## Các mốc có bằng chứng

| Ngày | Hạng mục | Kết quả ghi nhận | Căn cứ |
| --- | --- | --- | --- |
| 08/12/2026 | Kết nối Azure SQL từ máy phát triển | Đã kết nối `MemoriaLab_Dev` bằng SSMS và có kết quả kiểm tra kết nối từ backend local. | [Bàn giao kết nối Azure SQL](#bàn-giao-kết-nối-azure-sql--08122026) |
| 09–10/12/2026 | Tuyến API và backend Render | Ngày 09/12 có cấu hình chuyển tiếp API từ Vercel sang Render. Ngày 10/12 tài liệu ghi nhận backend đã triển khai trên Render. Ngày triển khai đầu tiên chưa xác định được. | [Commit cấu hình API](https://github.com/huytran31241023748-code/Memoria-Lab/commit/c7120d7) · [Commit ghi nhận Render](https://github.com/huytran31241023748-code/Memoria-Lab/commit/6ff9771) |
| 12/12/2026 | Cập nhật dữ liệu và cấu trúc Azure SQL | Tại mốc kiểm tra, ghi nhận 49 bảng, 3 biểu phí giao hàng đã duyệt, cùng các cập nhật cho Studio, Liên hệ, Wishlist và ảnh đánh giá. | [Kết quả đối chiếu Azure SQL](#cập-nhật-database-dùng-chung--12122026) |
| 13–14/12/2026 | Cập nhật nghiệp vụ và địa giới trên Azure SQL | Ghi nhận các đợt cập nhật file thành phẩm, danh mục, khuyến mãi, địa giới, tài nguyên Studio và cách tính giá bản in. Chi tiết và giới hạn đối chiếu ghi theo từng script. | [Sổ migration Azure SQL](../../backend/database/migrations/README.md) |
| 16/12/2026 | Kiểm tra website và API công khai | Trang chủ, API qua Vercel, API trực tiếp trên Render và readiness đều trả HTTP 200. API danh mục trả 8 sản phẩm, API tài nguyên trả 7 mẫu Studio. | [Kết quả kiểm tra trực tuyến](#kiểm-tra-trực-tuyến--16122026) |
| 20/12/2026 | Gợi ý Trang chủ và xác thực | Đối chiếu `031`, bảng OTP đăng ký, liên kết Google và migration xóa tài khoản trên `MemoriaLab_Dev`. SQL chạy trước khi merge PR #113. | [Kết quả kiểm tra Azure SQL](../../backend/database/migrations/README.md#xác-minh-gợi-ý-và-xác-thực-trên-azure-sql) |
| 20/12/2026 | Giao diện sau PR #113 | Render đã có nút Xóa tài khoản trong khi Vercel còn phục vụ PR #112. Lần kiểm tra sau đó, cả hai địa chỉ trả HTTP 200 và đã có nút. API readiness trực tiếp trên Render báo SQL đã kết nối. | [Commit merge PR #113](https://github.com/huytran31241023748-code/Memoria-Lab/commit/32a16113ed32a2724df1894bd05cc49d7f38ffbc) · [Vercel](https://memorialab.vercel.app/account.html) · [Render](https://memoria-lab.onrender.com/account.html) |

Ở mốc 20/12, kiểm tra trực tuyến chỉ đọc HTML và trạng thái kết nối. Lượt này chưa gửi OTP thật, thử Google thật hoặc xóa tài khoản thật.

## Kiểm tra trực tuyến — 16/12/2026

| Điểm kiểm tra | Kết quả |
| --- | --- |
| [Trang chủ trên Vercel](https://memorialab.vercel.app/) | HTTP 200 |
| [API qua Vercel](https://memorialab.vercel.app/api/health) | HTTP 200 |
| [API trực tiếp trên Render](https://memoria-lab.onrender.com/api/health) | HTTP 200 |
| [API readiness qua Vercel](https://memorialab.vercel.app/api/ready) | HTTP 200, truy vấn kiểm tra SQL thành công |
| [API danh mục sản phẩm](https://memorialab.vercel.app/api/products) | HTTP 200, trả 8 sản phẩm |
| [API mẫu Studio](https://memorialab.vercel.app/api/assets?type=template) | HTTP 200, trả 7 mẫu |

Đây là lượt kiểm tra chỉ đọc. Commit trong bảng là căn cứ từ GitHub. SHA của bản đang chạy trên từng dịch vụ chưa được đối chiếu với lịch sử deploy. Kết quả trên xác nhận truy cập và đọc dữ liệu ở các điểm đã kiểm tra. Tra [hồ sơ kiểm thử](../kiem-thu/) để xem bằng chứng theo từng nghiệp vụ.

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

Bàn giao này chỉ cập nhật hướng dẫn và trạng thái đã được Huy xác nhận trong cuộc trao đổi; không chạy migration, thay đổi quyền Azure hoặc triển khai Vercel. Đây là ghi chép lịch sử của mốc 08/12. Các mốc có bằng chứng bổ sung được ghi trong bảng tổng hợp.

## Cập nhật database dùng chung — 12/12/2026

Huy đã áp dụng và xác minh trên Azure SQL `MemoriaLab_Dev`: 007/008/012 (quy cách ảnh và mẫu), 010 (tiêu đề kỷ niệm), 011 (3 chỉ mục), 013 (liên hệ), wishlist-items và review-images. Kết quả cuối: 49 bảng dbo, 3 biểu phí approved (Z1/Z2/Z3 = 20.000/30.000/40.000đ, miễn phí từ 300.000đ sau voucher), cột memories.title 240 byte, ba bảng mới tồn tại. Chi tiết và thứ tự tại [sổ migration](../../backend/database/migrations/README.md). Đây là trạng thái SQL đã kiểm tra qua Azure Query editor, chưa phải xác nhận hoàn thành kiểm thử các luồng website.
