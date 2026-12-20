# Hoàn thiện luồng Sáng tạo bốn bước

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 3.
- **Công cụ AI được ghi nhận:** Gemini, Codex và GitHub Copilot theo từng lượt đã ghi.

## 1. Hoàn thiện luồng Sáng tạo bốn bước — 2026-12-11

- **Mục đích và việc AI hỗ trợ:** hoàn thiện đường đi cho SP1, SP2, SP3 và SP5 từ chọn sản phẩm, chụp ảnh, chỉnh trong Studio đến xem trước khi in. Gemini hỗ trợ rà scope và trải nghiệm; Codex và Copilot hỗ trợ cập nhật giao diện, JavaScript, bộ khung tích hợp sẵn, menu/footer và kiểm thử.
- **Phần việc cụ thể:** tạo các màn chọn sản phẩm, Photobooth và preview; nối trạng thái sản phẩm, khung đã chọn và ảnh chụp giữa các bước; cập nhật responsive và fixture kiểm tra HTML. Phần giỏ hàng/lưu nháp khi chạy static server vẫn dùng `localStorage` do chưa có backend SQL/cart service trong môi trường đó.
- **Tự kiểm tra và trách nhiệm:** tôi rà scope sản phẩm, kiểm tra các đường đi camera và chuyển bước trên trình duyệt local, chạy `node --check` cho 5 tệp JavaScript, `npm.cmd test` và `git diff --check`. Tôi chịu trách nhiệm với phạm vi, việc rà kết quả và các giới hạn đã ghi; kiểm tra local không xác nhận tích hợp backend.
- **Bằng chứng:** code được ghi trong commit `c53395f`; khai báo ban đầu được thêm trong `88437d4`. Hồ sơ khi đó ghi 371 test đạt, 0 lỗi, 4 bỏ qua do môi trường Windows/SQL và 2 TODO; trình duyệt local được dùng tại `localhost:5500` để kiểm tra camera và luồng giỏ hàng.
