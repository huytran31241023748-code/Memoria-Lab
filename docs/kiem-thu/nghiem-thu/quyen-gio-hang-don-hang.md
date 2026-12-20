# Phiếu nghiệm thu — Quyên

**Loại: Cả hai. DL: 13/12. Trạng thái: Đã chạy lượt 1 (13–14/12); 48 ca: 44 đạt, 4 không đạt; chờ kiểm tra lại sau khi merge PR #84.**
Phiên bản thử: bản triển khai trên Vercel lúc 13/12/2026 23:39–14/12/2026 00:57 (Huy chuyển về Vercel ngày 14/12).
Phần kiểm tra theo [giai đoạn 6](../../ke-hoach/giai-doan-6.md); nội dung báo cáo theo [bảng mục lục](../../bao-cao/phan-cong-muc-luc.csv).
Chi tiết từng ca ở [sổ kết quả](../ket-qua.csv) (mã TC-GH, TC-LX, TC-DT, TC-RS, TC-TT); lỗi ở [sổ lỗi](../loi-va-kiem-tra-lai.csv) (BUG-01 → BUG-11).

| Phiên bản/URL | Thiết bị/trình duyệt | Ca đã chạy | Kết quả thực tế | Bằng chứng | Lỗi/giới hạn | Người nhận |
| --- | --- | --- | --- | --- | --- | --- |
| https://memorialab.vercel.app (bản triển khai 13/12/2026 23:39–14/12/2026 00:57) | Chrome trên MacBook Pro M2, 1366px; DevTools 768/390px | TC-GH-01 → 20: giỏ trống, thêm/sửa/xóa, dòng thiếu ảnh, tải lại, mã giảm giá, checkout, phí giao, đơn hàng, email | 17 đạt, 3 không đạt | [Bằng chứng](../bang-chung/v6/) và `ket-qua.csv` | BUG-01 chưa đánh dấu ô xác nhận vẫn đặt được; BUG-03 số lượng không giới hạn; BUG-05 mất mạng báo "Failed to fetch". Đã sửa trong PR #84, chờ merge | Huy, Quang |
| https://memorialab.vercel.app (bản triển khai 13/12/2026 23:39–14/12/2026 00:57) | Chrome trên MacBook Pro M2, 1366px; DevTools 768/390px | TC-LX-01 → 10: sản phẩm → Studio/upload → giỏ → checkout → VNPay (hủy, tiếp tục thanh toán, thành công) → thành phẩm → trang kỷ niệm SP7 | 10 đạt. Đơn ML20261214-000009, 226.300đ, mã giao dịch VNP15768187 | `../bang-chung/v6/36_TC-LX-05a.png`, `41_TC-LX-07.png` | BUG-02 dòng vàng "chưa chuyển được vào giỏ" và icon giỏ đếm sai. Đã sửa trong PR #84 | Huy, Quang, Vũ Huy |
| https://memorialab.vercel.app (bản triển khai 13/12/2026 23:39–14/12/2026 00:57) | Chrome trên MacBook Pro M2, 1366px; DevTools 768/390px | TC-DT-01 → 07: bấm lặp, hai tab, đăng xuất giữa chừng, tải lại trang kết quả, trả lần hai, sửa giỏ sau khi đặt | 7 đạt | `../bang-chung/v6/38_TC-DT-04.png`, `60_TC-DT-03b.png` | — | Huy, Quang |
| https://memorialab.vercel.app (bản triển khai 13/12/2026 23:39–14/12/2026 00:57) | Chrome trên MacBook Pro M2, 1366px; DevTools 768/390px; iPhone 14 Pro Safari | TC-RS-01 → 06, TC-TT-01 → 05: 6 màn × 3 cỡ; bàn phím, cảm ứng, thông báo | 10 đạt, 1 không đạt | `../bang-chung/v6/62_TC-TT-05.png` | BUG-07 giỏ tràn ngang trên iPhone 14 Pro (DevTools 390px không thấy). BUG-06 menu thiếu "Sáng tạo" ở checkout, trang kết quả. Đã sửa trong PR #84 | Huy, Quang |
| https://memoria-lab.onrender.com, 14/12/2026 01:50 | ChatGPT agent (trình duyệt kiểm thử) | Kiểm thử thăm dò: giỏ khách rồi đăng nhập, Thêm ảnh, Chỉnh sửa, hai tab, Back, đổi tỉnh, VNPay (đơn ML20261214-000012) | Phát hiện 4 lỗi mới | Báo cáo kiểm thử 14/12, ghi tại `loi-va-kiem-tra-lai.csv` | BUG-08, BUG-09 (Quyên, đã sửa trong PR #84); BUG-10 (Studio, chuyển Vanh/Huy); BUG-11 (chờ PR phường/xã) | Huy, Vanh, Vũ Huy |

Giới hạn: VNPay là Sandbox; chưa ghi được mã commit của bản Vercel lúc thử. BUG-04 (icon giỏ ở 4 trang Studio) và BUG-10 (nút "Cập nhật vào giỏ" trong Studio) thuộc trang Studio, đã báo Vanh/Huy. Phần chọn phường/xã ở checkout chưa nối, chờ bản vá của Vũ Huy.

Không đánh dấu đạt trước khi thử. Bằng chứng và phiếu là đầu vào để viết báo cáo, không thay nội dung Chương 4/5.

## Kiểm tra tích hợp PR #107 ngày 20/12/2026

- Đồng bộ nhánh Giỏ hàng và Checkout với `main` sau PR #110. Giữ quyết định bỏ API gửi bản sửa đơn hàng và bản sửa kiểm thử Dashboard trên `main`.
- Kiểm thử tự động trên Node.js 24 đạt 138/138 ca tập trung. Toàn bộ thư mục kiểm thử đạt 1.047 ca, không có lỗi, bỏ qua 3 ca cần môi trường riêng. `npm run check` đạt.
- PR không cần migration hay biến môi trường mới. Chưa xác nhận ví voucher trên Azure SQL thật hoặc luồng thanh toán VNPay Sandbox xuyên suốt trên bản triển khai của PR.
