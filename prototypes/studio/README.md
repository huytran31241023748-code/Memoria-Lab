# Thử kỹ thuật Studio — Vanh

Mở `prototypes/studio/index.html` qua Live Server (hoặc chạy `python3 -m http.server 8080` từ thư mục gốc repo) để kiểm thử trực tiếp; tách khỏi luồng website chính.

- **Dữ liệu thử & font/khổ:**
  - **SP 1 (`TPL-PS-01`):** Photostrip 3 ô, khổ cắt `5 × 15 cm` (`591 × 1772 px`, 300 ppi), font `Be Vietnam Pro` / `Playfair Display`.
  - **SP 7 (`TPL-QR-01`):** Dải ảnh QR 3 ô + mã QR ma trận thật (`≥ 296 px` ở 300 ppi, quiet zone 4 mô-đun) dùng URL mẫu `https://memorialab.vn/memory/mem_101`.
  - **SP 8 (`cmb_801`):** Combo 2 thành phần (`5 × 15 cm` 3 ô và `10 × 15 cm` 1 ô), tắt QR, giữ state riêng khi chuyển tab và xuất đủ 2 file PNG riêng biệt.
- **Kết quả thực & giới hạn:** Đã kiểm thử đạt lưu/mở cấu hình JSON (`memoria_studio_proto_save_v2`), xuất file PNG 300 ppi (lề an toàn `36 px` ẩn khi xuất, chặn file `> 20 MiB`) và hoàn tác Undo đủ 20 bước đồng bộ ô nhập.
- **Lưu ý:** Không dùng file thử như bằng chứng Studio đã hoàn thành; đưa kết quả phù hợp vào đặc tả/báo cáo.
