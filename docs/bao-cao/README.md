# Nội dung báo cáo và đối chiếu mục lục

> Dùng [báo cáo nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit) để đối chiếu mục lục cuối. CSV đối chiếu mục lục và bảng phân công tám thành viên trong bản Word đã chốt. Phụ lục AI Agent dẫn một link tới [AGENTS.md](../../AGENTS.md). [AI Usage Log](../../AI_USAGE_LOG.md) là phụ lục nhật ký riêng.

Phụ lục hướng dẫn cài đặt và khởi chạy hệ thống dẫn tới [Setup Guide](../SETUP_GUIDE.md).

**Nơi viết:** [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit), đúng thẻ chương/mục. Không chuyển toàn bộ bài viết sang GitHub.
Repository giữ mã, dữ liệu, hướng dẫn và minh chứng kỹ thuật; tệp này chỉ chỉ dẫn việc viết.

[CSV phân công mục lục](phan-cong-muc-luc.csv) có 156 mục lá theo mục lục Word. Mỗi mục có một người tổng hợp và một nguồn đối chiếu trong repo. Dòng bổ sung `2.4.2` giữ phân công của Quang cho nội dung ở Bảng 2.13; mục lục Word chưa hiển thị tiêu đề riêng này. Bản phân công 230 mục thuộc [mốc lập kế hoạch](https://github.com/huytran31241023748-code/Memoria-Lab/blob/09f353b/docs/bao-cao/phan-cong-muc-luc.csv).

| Thành viên | Trang, phần việc và nguồn đối chiếu |
| --- | --- |
| Trần Lâm Huy | Liên hệ, trang kỷ niệm QR, tích hợp và triển khai. [Nhật ký triển khai](../trien-khai/phien-ban.md). |
| Nguyễn Hoàng Kim Anh | Danh sách, chi tiết và quy cách tám sản phẩm. [Bàn giao danh mục](../ban-giao/api-san-pham-studio-kim-anh.md). |
| Vương Thị Anh | Figma khu vực Sáng tạo, Photobooth, Custom Studio và Xem trước & Đặt in. [Nghiệm thu Studio](../kiem-thu/nghiem-thu/vanh-thiet-ke-studio.md). |
| Lâm Phú Cường | Admin, Dashboard, voucher, template, tài nguyên và thành phẩm. [Bàn giao Admin](../ban-giao/README.md). |
| Vũ Trọng Huy | Hướng dẫn, FAQ, chính sách, thanh toán, vận chuyển và triển khai chức năng gợi ý. [API](../api/README.md) · [Gợi ý sản phẩm](../recommendation/README.md). |
| Phạm Đình Quang | Giới thiệu, xác thực, hồ sơ, địa chỉ, Thiết kế của tôi, Wishlist, người dùng và đánh giá trong Admin. [Hồ sơ xác thực và kiểm thử](../kiem-thu/account-otp-social.md). |
| Nguyễn Ngọc Thúy Quyên | Figma trang công khai, tài khoản và luồng mua hàng. Phát triển giỏ, checkout, kết quả đặt hàng và theo dõi đơn ở Customer và Admin. [Nghiệm thu giỏ và đơn](../kiem-thu/nghiem-thu/quyen-gio-hang-don-hang.md). |
| Vũ Hà Phi Yến | Trang chủ, Figma nhận diện, thành phần dùng chung và Admin. Hỗ trợ bàn giao lưu trữ, email và chân trang. [Kiểm thử giao diện chung](../kiem-thu/site-brand-consistency-2026-12-13.md) · [Bàn giao email](../ai-usage/vu-ha-phi-yen/gd2-shared-email-service.md). |

| Phần | Nội dung viết | Mốc |
| --- | --- | --- |
| Chương 1 và phần yêu cầu/quy trình Chương 2 được giao GĐ1 | Viết mục tiêu, phạm vi, khảo sát, yêu cầu/quy trình/kiến trúc dự kiến | 03/12 |
| Phân tích phiên bản nền tảng Chương 2 | Chỉ ra đúng baseline, file, dữ liệu và luồng đã có; phần chưa có phải ghi chưa có | 05–10/12 theo bảng |
| Chương 3 | Hướng làm, file/lớp xử lý, dữ liệu, giao diện, trước/sau và bằng chứng thực tế | GĐ2–4; mô tả chính hoàn thiện 09–10/12 |
| Chương 4 | Môi trường, ca thử, thực tế, lỗi, bản sửa, kiểm tra lại, giới hạn | GĐ4–6; cập nhật sau khi có bằng chứng |
| Chương 5 | Kết quả, hạn chế, hướng phát triển từ nghiệm thu | Sau khi nhận đủ kết quả 13/12 |

Chương 3 mô tả thao tác, đường đi qua tệp xử lý, quy tắc nghiệp vụ và đầu ra đã kiểm tra. Mục **Mã nguồn** ghi một câu về nhiệm vụ của đoạn mã, kèm đường dẫn tệp và một dòng hoặc khoảng dòng. Dùng **Copy permalink** trên GitHub để giữ phiên bản trích dẫn. Mục **Giải thích mã nguồn** mô tả trình tự xử lý và điều kiện nghiệp vụ.
Mỗi hình có tên và chú thích chức năng/phiên bản; không dùng ảnh lab thay bằng chứng dự án.
Tổng hợp/dàn trang Word và slide có lịch riêng; không đặt hạn ngày 14/12 khi nhóm chưa chốt.
