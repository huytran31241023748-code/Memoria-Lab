# Kế hoạch và mẫu kiểm thử — Quang

**Mẫu chưa điền kết quả.** Quang lập khung 03/12, bộ ca 07/12; chạy tích hợp 10, retest 12 và nghiệm thu 13.
Ghi phiên bản/URL, hệ điều hành, trình duyệt/phiên bản, 1366/768/390 khi có thử và dữ liệu/tài khoản từng vai trò.
Chuẩn bị hai Customer và một Admin; không công khai mật khẩu cố định trên repository.

Mỗi ca: mã yêu cầu, module, điều kiện, dữ liệu nhập, các bước, mong đợi, thực tế, trạng thái,
người chạy, commit/URL, đường dẫn bằng chứng, lỗi liên quan. Kết quả chưa chạy để **Chưa chạy**, không điền Đạt.

Phải có luồng camera bị từ chối; lưu/mở/PNG/combo; khác thiết kế khác dòng giỏ; đổi giá/sửa giỏ sau đặt;
COD cá nhân hóa; VNPay thành công/thất bại/hủy/chậm/lặp/sai tiền; sửa/duyệt lại đúng file; quyền file/đơn/QR;
voucher giới hạn/đồng thời; email lỗi nhưng đơn không mất; backup/restore/máy khác.
Sổ kết quả [ket-qua.csv](ket-qua.csv), lỗi [loi-va-kiem-tra-lai.csv](loi-va-kiem-tra-lai.csv).

## Bộ ca GĐ1 của Quang

Bộ ca dưới đây là mẫu để bàn giao và dùng khi module tương ứng có bản chạy. Dữ liệu dùng hai Customer A/B và một Admin thử nghiệm, mỗi tài khoản có hồ sơ, địa chỉ và tài nguyên riêng. Mật khẩu chỉ cấp trong môi trường thử. Với ca chưa có chức năng, ghi **Chưa chạy** cùng phụ thuộc, không suy diễn đạt từ kiểm tra middleware hoặc từ giao diện tĩnh.

| Mã ca | Yêu cầu | Điều kiện và dữ liệu | Các bước | Mong đợi | Phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| QA-GD1-01 | FR-AUTH-01 | Email mới, email đã tồn tại và dữ liệu sai | Gửi đăng ký từng bộ dữ liệu | Email hợp lệ tạo Customer; trùng/sai bị từ chối; client không chọn được Admin | Auth, SQL |
| QA-GD1-02 | FR-AUTH-01, NFR-SEC-01 | Customer A, Admin, mật khẩu sai | Đăng nhập từng tài khoản; dùng lại phiên sau đăng xuất | Đúng tài khoản/role; mật khẩu sai bị từ chối; phiên cũ hết quyền sau logout | Auth, session, SQL |
| QA-GD1-03 | FR-AUTH-03, NFR-SEC-01 | Customer A/B có hồ sơ, địa chỉ khác nhau | A đọc/sửa của A; thay ID thành địa chỉ B | A lưu/đọc lại được; dữ liệu B không bị lộ/sửa | Auth, address, SQL |
| QA-GD1-04 | FR-AUTH-03, FR-ORD-01 | A đã đặt đơn dùng địa chỉ cũ | Sửa địa chỉ hồ sơ rồi đọc đơn cũ | Địa chỉ snapshot của đơn giữ giá trị lúc đặt | Auth, orders, SQL |
| QA-GD1-05 | FR-AUTH-04 (Should), Q14 | Link khôi phục mới/đã dùng/hết hạn | Yêu cầu link, đặt mật khẩu rồi thử dùng lại | Token một lần; link sai/hết hạn bị từ chối; phản hồi yêu cầu không tiết lộ email tồn tại | Auth, email, Q14 |
| QA-GD1-06 | FR-STU-11, FR-CART-01, Q07 | Guest có thiết kế tạm | Bấm lưu giỏ, đăng nhập A thành công và mở giỏ | Thiết kế giữ đúng ảnh/chữ; một dòng giỏ thuộc A; lỗi đăng nhập không tạo dòng | Studio, auth, cart, Q07 |
| QA-GD1-07 | FR-CART-01, FR-STU-08, NFR-SEC-01 | Giỏ/thiết kế của A và B | Dùng phiên A thay ID dòng giỏ/thiết kế bằng của B | API từ chối; dữ liệu B không đổi và không lộ | Cart, designs, auth |
| QA-GD1-08 | FR-ORD-05, NFR-SEC-01 | Đơn và ảnh riêng của B | Dùng phiên A thay ID đơn/file bằng của B | API từ chối ở server; không lộ đơn hay ảnh nguồn | Orders, uploads, auth |
| QA-GD1-09 | FR-ADM-06, NFR-SEC-01 | Phiên Customer A và Admin | Gọi cùng route Admin bằng hai phiên và khi chưa đăng nhập | Chưa đăng nhập 401, Customer 403; Admin qua chốt quyền và xử lý theo trạng thái nghiệp vụ | Admin, auth |
| QA-GD1-10 | FR-PRD-09, Q14 | A đã mua sản phẩm trong đơn hoàn thành; B chưa mua | Hai tài khoản gửi review; thử điểm ngoài thang đã duyệt | A đủ điều kiện; B bị từ chối; điểm và số lượt theo Q14 | Reviews, orders, Q14 |
| QA-GD1-11 | FR-MEM-03/04, NFR-SEC-10, Q06–Q07 | QR SP7 của A ở các trạng thái nháp/bật/tắt/hết hạn/hủy; ảnh nguồn riêng | Mở link khi còn hiệu lực, thử link ở từng trạng thái và thử dùng link đọc đơn/ảnh nguồn B | Chỉ trang `active`, còn hạn và đơn chưa hủy cho xem phần đã chia sẻ; trạng thái khác báo không khả dụng; link không cấp quyền đọc đơn/ảnh riêng | Memories, bản tích hợp theo Q06–Q07 đã chốt cho SP7 |
| QA-GD1-12 | NFR-SEC-02 | Chuỗi HTML/script và ID bất thường | Gửi vào trường hồ sơ, địa chỉ, lời nhắn; mở lại trang hiển thị | Không thực thi script, không thay đổi truy vấn hoặc lộ lỗi SQL | Auth, memories, SQL |

Khi chạy, chép một dòng cho mỗi bộ dữ liệu/biến thể vào `ket-qua.csv`. Ghi `thuc_te`, `trang_thai`, người chạy, commit hoặc URL bản triển khai và bằng chứng. Trường hợp thất bại ghi mã lỗi đối chiếu `loi-va-kiem-tra-lai.csv`; chạy lại trên cùng điều kiện và ghi bản sửa. Ca phụ thuộc quyết định Qxx chỉ chốt mong đợi chi tiết sau khi nhóm phê duyệt chính sách tương ứng.
