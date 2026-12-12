# Giai đoạn 3 · Trang Sản phẩm

- Công cụ hỗ trợ gồm Codex, trình duyệt và ImageGen. Đầu vào gồm Figma của nhóm, ảnh minh họa của tám sản phẩm và tư liệu trang trí Giáng sinh.
- AI hỗ trợ bố trí banner, bộ tìm kiếm/lọc/sắp xếp và hiệu ứng cuộn, tuyết, trang trí tương tác trên laptop, tablet và điện thoại. Bộ lọc dùng API catalog hiện có và cập nhật dữ liệu giỏ theo ID để giữ các món nằm ngoài kết quả lọc.
- Bộ lọc QR đọc cột `product_components.has_qr` hiện có. Script kiểm tra chỉ đọc chạy trên SQL Server local `MemoriaLab_SchemaTest` trả `PRODUCT_DISCOVERY_READY` cho đủ tám sản phẩm, trong đó chỉ ID 7 có QR.
- Bản xem giao diện đã dùng dữ liệu thử. Chưa xác nhận API của nhánh trên Azure SQL hoặc Vercel Preview.
