# Điều chỉnh scope ảnh SP4/SP6

- Công cụ: Codex.
- Yêu cầu: SP4 đúng 1 ảnh; SP6 đúng 3 ảnh; giữ phân luồng và các sản phẩm còn lại.
- Hỗ trợ: đồng bộ cấu hình frontend, giới hạn bàn giao ảnh, validator backend, seed và migration 012; cập nhật kiểm thử.
- Bố cục tạm để xem trước: SP6 ba ô xếp dọc trên A5, mã `stack-3`; mẫu `TPL-SB-01` v2. Không mở luồng này vào Studio.
- Kiểm chứng: hồi quy frontend/backend cho số ảnh và ảnh chờ còn thiếu; SQL Server local với seed cũ/mới, chạy migration lặp, bảo toàn mẫu v1/SP8, rollback khi dữ liệu khác dự kiến.
- Giới hạn: chưa áp dụng Azure; chưa nghiệm thu R2/VNPay hoặc căn/cắt/xuất của luồng upload riêng. Không sửa bản thiết kế đã đặt hàng, không tự chuyển/cắt ảnh bản nháp cũ.

- Kết quả kiểm tra: check/build đạt; toàn bộ suite 465 ca, 460 pass, 0 fail, 3 skip, 2 todo. Ca bổ sung giỏ thiếu ảnh SP6 chạy riêng đạt (11/11 ca handoff).
