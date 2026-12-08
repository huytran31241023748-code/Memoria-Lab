# Kế hoạch và mẫu kiểm thử — Quang

**Trạng thái:** đã lập mẫu và 12 ca QA-GD1; đối chiếu lại mong đợi ngày 08/12 theo nhiệm vụ mẫu kiểm thử GĐ1 và bảng QUY ƯỚC CHUNG. Ca nghiệp vụ chưa chạy trên SQL/bản tích hợp. Mốc kế hoạch: kiểm thử tích hợp 10/12, kiểm tra lại 12/12, nghiệm thu 13/12. Kết quả chỉ được ghi sau lượt chạy thật.


## Cách dùng mẫu chung

Mỗi ca có mã, mã yêu cầu, module, điều kiện, dữ liệu, bước thử và kết quả mong đợi trước khi chạy. Khi thực hiện, ghi thêm kết quả thực tế, trạng thái, người chạy, commit hoặc URL, môi trường và bằng chứng vào [sổ kết quả](ket-qua.csv). Một biến thể dữ liệu hoặc một lần kiểm tra lại là một dòng riêng; giữ nguyên mã ca để truy vết. Mật khẩu thử, token, chuỗi kết nối và dữ liệu cá nhân thật không đưa vào repository.

| Thời điểm | Cột cần điền trong `ket-qua.csv` | Cách ghi |
| --- | --- | --- |
| Lập ca | `ma_ca`, `ma_yeu_cau`, `module`, `dieu_kien`, `du_lieu`, `cac_buoc`, `mong_doi` | Ghi tài khoản A/B/Admin, chủ sở hữu tài nguyên, trạng thái đơn/thanh toán và từng biến thể đầu vào; ngưỡng Qxx chưa chốt giữ nhãn phụ thuộc. |
| Trước khi chạy | `commit`, `url` | Xác định bản mã và môi trường. Ca giao diện ghi thêm thiết bị, hệ điều hành, trình duyệt/phiên bản và kích thước 1366/768/390 trong `dieu_kien` hoặc `bang_chung`. |
| Sau khi chạy | `thuc_te`, `trang_thai`, `nguoi_chay`, `bang_chung` | Chỉ ghi **Đạt** khi thực tế khớp mong đợi và có bằng chứng; lệch là **Không đạt**; chưa có bản chạy hoặc đầu vào là **Chưa chạy** cùng lý do. |
| Khi có lỗi | `ma_loi` | Ghi cùng mã lỗi tại [sổ lỗi và kiểm tra lại](loi-va-kiem-tra-lai.csv), nêu bước tái hiện, commit lỗi/sửa, người kiểm tra lại và bằng chứng. |

Ví dụ lập QA-GD1-03: Customer A và B có địa chỉ riêng; A sửa địa chỉ của mình rồi gửi yêu cầu với ID địa chỉ của B. Mong đợi API từ chối yêu cầu thứ hai và dữ liệu B không đổi. Khi chưa có API/SQL, để `thuc_te` và `bang_chung` trống, `trang_thai` là **Chưa chạy**, ghi phụ thuộc trong `dieu_kien`; không dùng kết quả test middleware nền để điền **Đạt** cho ca này.

Bộ ca tích hợp của cả nhóm sẽ mở rộng tới camera bị từ chối, lưu/mở/PNG/combo, hai thiết kế thành hai dòng giỏ, COD cá nhân hóa, các trạng thái VNPay, duyệt lại đúng file, quyền file/đơn/QR, voucher đồng thời, email lỗi và sao lưu/khôi phục. Các ca đó cần chủ module bổ sung điều kiện và bằng chứng riêng trước khi nghiệm thu.

## Bộ ca GĐ1 của Quang

Bộ ca dưới đây là mẫu để bàn giao và dùng khi module tương ứng có bản chạy. Dữ liệu dùng hai Customer A/B và một Admin thử nghiệm, mỗi tài khoản có hồ sơ, địa chỉ và tài nguyên riêng. Mật khẩu chỉ cấp trong môi trường thử. Với ca chưa có chức năng, ghi **Chưa chạy** cùng phụ thuộc, không suy diễn đạt từ kiểm tra middleware hoặc từ giao diện tĩnh.

| Mã ca | Yêu cầu | Điều kiện và dữ liệu | Các bước | Mong đợi | Phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| QA-GD1-01 | FR-AUTH-01 | Email mới, email đã tồn tại và biến thể trùng sau chuẩn hóa, dữ liệu sai | Gửi đăng ký từng bộ dữ liệu; thử tự khai vai trò Admin | Email hợp lệ tạo Customer; trùng/sai bị từ chối; client không chọn được Admin | Auth, SQL; dùng chính sách chuẩn hóa/đầu vào được áp dụng khi triển khai |
| QA-GD1-02 | FR-AUTH-01, NFR-SEC-01 | Customer A, Admin, tài khoản locked, mật khẩu sai; phiên ở các mốc 30 phút không hoạt động và 24 giờ từ lúc tạo | Đăng nhập từng tài khoản; dùng lại phiên sau đăng xuất, khi hết hạn và khi tài khoản bị khóa | Đúng tài khoản/role; sai mật khẩu và tài khoản locked bị từ chối; phiên hết quyền sau logout, ngay khi chạm hạn 30 phút không hoạt động hoặc 24 giờ tuyệt đối; mã phiên không lưu rõ trong SQL | Auth, session, SQL; thông số thử sai theo bản triển khai được xác nhận |
| QA-GD1-03 | FR-AUTH-03, NFR-SEC-01 | Customer A/B có hồ sơ, địa chỉ khác nhau; A có địa chỉ mặc định | A đọc/sửa của A; thay ID thành địa chỉ B; thử đặt hai địa chỉ mặc định cho A | A lưu/đọc lại được; dữ liệu B không bị lộ/sửa; A có tối đa một địa chỉ mặc định | Auth, address, SQL; thao tác mặc định theo hợp đồng địa chỉ khi triển khai |
| QA-GD1-04 | FR-AUTH-03, FR-ORD-01 | A đã đặt đơn dùng địa chỉ cũ | Sửa địa chỉ hồ sơ rồi đọc đơn cũ | Địa chỉ snapshot của đơn giữ giá trị lúc đặt | Auth, orders, SQL |
| QA-GD1-05 | FR-AUTH-04 (Should) | Link khôi phục mới/đã dùng/hết hạn 30 phút | Yêu cầu link, đặt mật khẩu rồi thử dùng lại, thử sau 30 phút và dùng lại phiên cũ | Token một lần, chỉ dùng trước hạn 30 phút; link sai/hết hạn/đã dùng bị từ chối; phản hồi yêu cầu không tiết lộ email tồn tại; phiên cũ mất hiệu lực sau đặt lại mật khẩu | Auth, email, session, SQL |
| QA-GD1-06 | FR-STU-11, FR-CART-01, Q07 | Guest có thiết kế tạm | Bấm lưu giỏ, đăng nhập A thành công và mở giỏ | Thiết kế giữ đúng ảnh/chữ; một dòng giỏ thuộc A; lỗi đăng nhập không tạo dòng | Studio, auth, cart, Q07 |
| QA-GD1-07 | FR-CART-01, FR-STU-08, NFR-SEC-01 | Giỏ/thiết kế của A và B | Dùng phiên A thay ID dòng giỏ/thiết kế bằng của B | API từ chối; dữ liệu B không đổi và không lộ | Cart, designs, auth |
| QA-GD1-08 | FR-ORD-05, NFR-SEC-01 | Đơn và ảnh riêng của B | Dùng phiên A thay ID đơn/file bằng của B | API từ chối ở server; không lộ đơn hay ảnh nguồn | Orders, uploads, auth |
| QA-GD1-09 | FR-ADM-06, FR-PAY-01, NFR-SEC-01 | Phiên Customer A và Admin; đơn COD chưa thu, có số phải thu từ server | Gọi route Admin khi chưa đăng nhập, bằng Customer và bằng Admin; thử thu đủ có căn cứ, thiếu căn cứ, số thu lệch và giao thành công chưa thu | Chưa đăng nhập 401, Customer 403; chỉ Admin qua chốt quyền. Thu đủ có căn cứ mới ghi `payment_status=paid` và `collection_status=collected`; số thu lệch ghi `payment_status=needs_review`, giữ nguyên `order_status`; giao thành công không tự ghi đã thu | Admin, auth, COD, đơn, SQL; chi tiết bằng chứng/xử lý giao lỗi còn theo Q10–Q11 |
| QA-GD1-10 | FR-PRD-09 | A có dòng đơn đã hoàn thành; B chưa mua; điểm 0, 1, 5, 6 | A gửi review 1–5 sao cho dòng đơn, thử gửi lần hai; B gửi review; thử điểm ngoài 1–5 | Chỉ A được tạo một review trên dòng đơn đã hoàn thành; lần hai, B và điểm 0/6 bị từ chối | Reviews, orders, SQL; sửa/kiểm duyệt review còn theo Q14 |
| QA-GD1-11 | FR-MEM-03/04, NFR-SEC-10, Q06–Q07 | QR SP7 của A ở các trạng thái nháp/bật/tắt/hết hạn/hủy; ảnh nguồn riêng | Mở link khi còn hiệu lực, thử link ở từng trạng thái và thử dùng link đọc đơn/ảnh nguồn B | Chỉ trang `active`, còn hạn và đơn chưa hủy cho xem phần đã chia sẻ; trạng thái khác báo không khả dụng; link không cấp quyền đọc đơn/ảnh riêng | Memories, bản tích hợp theo Q06–Q07 đã chốt cho SP7 |
| QA-GD1-12 | NFR-SEC-02 | Chuỗi HTML/script và ID bất thường | Gửi vào trường hồ sơ, địa chỉ, lời nhắn; mở lại trang hiển thị | Không thực thi script, không thay đổi truy vấn hoặc lộ lỗi SQL | Auth, memories, SQL |

Khi chạy, chép một dòng cho mỗi bộ dữ liệu/biến thể vào `ket-qua.csv`. Ghi `thuc_te`, `trang_thai`, người chạy, commit hoặc URL bản triển khai và bằng chứng. Trường hợp thất bại ghi mã lỗi đối chiếu `loi-va-kiem-tra-lai.csv`; chạy lại trên cùng điều kiện và ghi bản sửa. Ca phụ thuộc quyết định Qxx chỉ chốt mong đợi chi tiết sau khi nhóm phê duyệt chính sách tương ứng.

**Phạm vi GĐ1:** bàn mẫu, 12 mã ca và yêu cầu seed hai Customer/một Admin. Nhu cầu dữ liệu phát sinh từ mẫu sau được bổ sung theo đợt, không chặn seed ban đầu. Các biến thể kỹ thuật auth nghiên cứu thêm nằm tại [thiết kế GĐ2](../architecture/modules/auth.md#biến-thể-kiểm-thử-kỹ-thuật-và-chính-sách-auth); chúng không phải điều kiện bổ sung để nghiệm thu mẫu GĐ1.
