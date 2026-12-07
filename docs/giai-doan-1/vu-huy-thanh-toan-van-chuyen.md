# ĐẶC TẢ THANH TOÁN, COD, PHÍ VÀ VẬN CHUYỂN – MEMORIA LAB

Người phụ trách nghiệp vụ: **Vũ Huy**. Người điều phối và chốt quyết định: **Huy (leader)**.

## 0. Mục đích, phạm vi và nguyên tắc

**Mục đích.** Tài liệu quy định phương thức thanh toán, các lần giao dịch, việc thu tiền khi giao hàng (COD – Cash on Delivery), phí giao hàng, dữ liệu vận chuyển, yêu cầu giao diện liên quan và cấu hình VNPay Sandbox. Đây là căn cứ để Yến thiết kế dữ liệu, Quyên tính tổng tiền và xây dựng checkout, Cường xây dựng màn hình quản trị, Quang lập ca kiểm thử và phân quyền.

**Phạm vi.**

| Thuộc tài liệu này | Không thuộc tài liệu này |
| --- | --- |
| Nghiệp vụ payment, payment attempt, thu COD, shipment, bảng phí | Schema/migration (Yến), đơn hàng và tổng tiền (Quyên), bảng trạng thái chính thức và Admin (Cường), xác thực/phân quyền (Quang), Studio và file in (Vanh), dữ liệu sản phẩm (Kim Anh) |
| Tình huống thành công, thất bại, hủy, chậm, lặp, sai dữ liệu | Chọn hãng vận chuyển, tích hợp API vận chuyển, tự đặt biểu phí |
| Yêu cầu màn hình checkout, kết quả thanh toán, Admin (phần thanh toán/vận chuyển) | Mô tả màn hình hoặc chức năng như đã triển khai |
| Bảng tình trạng cấu hình VNPay Sandbox | Khóa bí mật thật, giao dịch tiền thật |

Tên trường và tên trạng thái trong tài liệu là **hợp đồng logic**, chưa phải tên bảng/cột chính thức; tên vật lý do Yến xác nhận, tên trạng thái thống nhất với bảng trạng thái của Cường (mục 2.6.7 báo cáo).

**Nguyên tắc áp dụng** (đã được nhóm xác nhận trong `REQUIREMENTS.md` và `docs/business-workflow.md`):

1. VNPay và COD là hai luồng xử lý khác nhau.
2. Chỉ backend được xác nhận thanh toán VNPay, sau khi kiểm tra chữ ký, mã đơn và số tiền. Trang trả về trên trình duyệt (Return URL) không đủ căn cứ ghi đã thanh toán.
3. Đặt đơn COD không có nghĩa đã thu tiền.
4. Đơn COD, kể cả hàng cá nhân hóa, vẫn được duyệt và sản xuất khi các điều kiện khác đạt, dù chưa thu tiền.
5. Backend tính lại tiền hàng, phí và voucher; không tin số liệu gửi từ giao diện.
6. Trạng thái đơn, duyệt thiết kế, thanh toán, vận chuyển và thu COD là các nhóm riêng.
7. Giao dịch VNPay Sandbox không phải tiền thật, không được tính là khoản thu hoặc khoản hoàn thực tế.

**Nhãn sử dụng:** **[Đã xác nhận]** – có trong tài liệu nhóm; **[Đề xuất]** – Vũ Huy đề xuất, chờ người có thẩm quyền duyệt; **[Chờ xác nhận: …]** – chưa có thông tin hoặc quyết định, ghi người cần cung cấp.

---

## 1. Thanh toán

### 1.1. Các đối tượng cần phân biệt

| # | Đối tượng | Trả lời câu hỏi | Chủ nghiệp vụ |
| --- | --- | --- | --- |
| 1 | Phương thức thanh toán của đơn | Khách chọn trả bằng gì (`COD` hoặc `VNPAY`)? | Vũ Huy đặc tả; Quyên lưu trong đơn |
| 2 | Lần thanh toán (payment attempt) | Mỗi lần thử trả tiền diễn ra thế nào? Một đơn VNPay có thể có nhiều lần thử, mỗi lần có mã tham chiếu riêng | Vũ Huy |
| 3 | Trạng thái thanh toán của đơn | Nghĩa vụ trả tiền của đơn hiện ra sao? | Vũ Huy |
| 4 | Thu COD (COD collection) | Tiền mặt khi giao đã thu thực tế chưa, bao nhiêu, ai xác nhận? | Vũ Huy |
| 5 | Trạng thái đơn hàng | Đơn đang ở bước xử lý nào? | **Quyên** |
| 6 | Vận chuyển (shipment) | Hàng đang ở đâu trong quá trình giao? | Vũ Huy đặc tả; thao tác Admin do Cường ghép |

Quan hệ dự kiến **[Đề xuất, chờ xác nhận: Yến]**: một đơn – nhiều lần thanh toán; một đơn COD – một bản ghi thu COD; một đơn – một lô vận chuyển (giao nhiều đợt chưa thuộc phạm vi); một lần thanh toán – nhiều sự kiện phản hồi (`payment_events`) để lưu vết đối soát và chống ghi nhận lặp.

### 1.2. Trường dữ liệu trên đơn

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `payment_method` | Phương thức khách chọn khi đặt | enum | Có | Chỉ `COD` hoặc `VNPAY`; đổi phương thức sau đặt theo chính sách chưa chốt | `VNPAY` |
| `payment_status` | Tình trạng nghĩa vụ thanh toán | enum | Có | Xem 1.4; chỉ service thanh toán/COD được ghi | `unpaid` |
| `amount_due` | Tên logic của tổng phải trả, đọc từ `orders.grand_total` của [Quyên](quyen-gio-hang-don-hang.md) | Số nguyên VND | Có | Dùng giá trị đã chốt lúc đặt. Không tính lại ở module thanh toán hoặc tạo thêm cột tổng tương đương trên đơn. | `278000` |
| `payment_status_updated_at` | Thời điểm đổi trạng thái thanh toán gần nhất | ngày giờ ISO 8601 | Có | Tự ghi khi đổi | `2026-12-10T03:15:00Z` |

### 1.3. Trường dữ liệu của lần thanh toán

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `attempt_id` | Khóa nội bộ | số nguyên | Có | Duy nhất | `9001` |
| `order_id` | Đơn liên quan | khóa ngoại | Có | Đơn tồn tại, là đơn VNPay, chưa hủy | `1203` |
| `provider` | Cổng thanh toán | enum | Có | Chỉ `VNPAY` | `VNPAY` |
| `environment` | Môi trường | enum | Có | `sandbox` / `production`; đồ án dùng `sandbox` | `sandbox` |
| `txn_ref` | Mã tham chiếu gửi cổng (`vnp_TxnRef`) | chuỗi ≤ 100 | Có | **Duy nhất cho từng lần thử**, không dùng lại mã đơn trần. Đề xuất `ML{order_id}-{lần thử}` | `ML1203-2` |
| `amount` | Số tiền yêu cầu | số nguyên VND | Có | Bằng `amount_due` lúc tạo lần thử; chỉ nhân 100 khi gửi sang VNPay | `278000` |
| `currency` | Đơn vị tiền | chuỗi | Có | Chỉ `VND` | `VND` |
| `status` | Trạng thái lần thử | enum | Có | Xem 1.4 | `pending` |
| `created_at` | Lúc tạo yêu cầu | ngày giờ | Có | Tự ghi | `2026-12-10T03:10:00Z` |
| `expires_at` | Hạn hiệu lực URL thanh toán | ngày giờ | Có | **[Chờ xác nhận: Huy – thời hạn]**; quá hạn chưa có kết quả hợp lệ → `expired` | — |
| `responded_at` | Lúc nhận phản hồi IPN hợp lệ đầu tiên | ngày giờ | Không | Ghi một lần | `2026-12-10T03:12:41Z` |
| `gateway_txn_no` | Mã giao dịch phía cổng (`vnp_TransactionNo`) | chuỗi | Không | Dùng đối soát | `14123456` |
| `bank_code` | Ngân hàng/phương thức tại cổng | chuỗi | Không | Chỉ để tra cứu | `NCB` |
| `response_code` | Mã kết quả (`vnp_ResponseCode`) | chuỗi | Không | `00` là thành công theo tài liệu VNPay; đối chiếu lại tài liệu tích hợp chính thức khi triển khai | `00` |
| `transaction_status` | Tình trạng giao dịch (`vnp_TransactionStatus`) | chuỗi | Không | Kết hợp với `response_code` | `00` |
| `response_message` | Diễn giải ngắn cho Admin | chuỗi ≤ 255 | Không | Không chứa dữ liệu thẻ hoặc secret | `Giao dịch thành công` |
| `signature_valid` | Kết quả kiểm tra chữ ký | đúng/sai | Không | Phải `true` mới xét thành công | `true` |
| `amount_matched` | Số tiền phản hồi khớp `amount` | đúng/sai | Không | Phải `true` mới xét thành công | `true` |
| `reconciliation_status` | Tình trạng đối soát | enum | Có | `not_required`, `pending`, `matched`, `mismatch` | `not_required` |
| `reconciliation_note` | Ghi chú đối soát | chuỗi | Khi `mismatch` | Bắt buộc có nội dung | `IPN thành công sau khi đơn đã hủy` |
| `reconciled_by`, `reconciled_at` | Người và thời điểm đối soát | khóa ngoại, ngày giờ | Không | Chỉ vai trò có quyền | `admin01` |

Tên tham số VNPay (`vnp_TxnRef`, `vnp_TransactionNo`, `vnp_ResponseCode`, `vnp_TransactionStatus`) và ý nghĩa mã `00` được ghi theo tài liệu công khai của VNPay, chưa đối chiếu với tài liệu tích hợp chính thức của tài khoản Sandbox **[Chưa xác minh nguồn]**.

Nhật ký phản hồi `payment_events` **[Đề xuất]**: `attempt_id`, `source` (`return`/`ipn`/`manual_query`), `received_at`, `raw_params` (đã loại bỏ chữ ký và mọi giá trị bí mật), `signature_valid`, `processing_result` (`applied`/`duplicate`/`rejected`), `note`. Mọi phản hồi đều được lưu, kể cả phản hồi lặp hoặc bị từ chối.

### 1.4. Trạng thái thanh toán dùng chung

Dùng các mã dưới đây cho checkout, đơn hàng và Admin. Trạng thái lần thử VNPay, thanh toán của đơn và thu COD được ghi riêng.

**Lần thanh toán**

| Mã | Nghĩa | Nguồn thay đổi |
| --- | --- | --- |
| `pending` | Đã tạo URL, chờ kết quả | Service tạo yêu cầu |
| `succeeded` | Thành công, chữ ký hợp lệ, đúng đơn, đúng tiền | Service IPN, chỉ một lần |
| `failed` | Cổng báo không thành công | Service IPN |
| `cancelled` | Khách hủy tại cổng | Service IPN |
| `expired` | Quá `expires_at` chưa có kết quả hợp lệ | Kiểm tra hạn hoặc khi khách thử lại |
| `needs_review` | Phản hồi bất thường: sai tiền, đến sau khi đơn hủy, thanh toán trùng | Service IPN; Admin đối soát |

**Thanh toán của đơn**

| Mã | Áp dụng | Nghĩa | Hiển thị gợi ý |
| --- | --- | --- | --- |
| `unpaid` | Cả hai | VNPay chưa có lần thanh toán hợp lệ, hoặc COD chưa xác nhận thu đủ | Chưa thanh toán |
| `paid` | Cả hai | VNPay đã xác nhận lần thử hợp lệ, hoặc COD đã xác nhận thu đủ | Đã thanh toán |
| `needs_review` | Cả hai | Cần đối soát | Đang kiểm tra thanh toán |
| `refund_requested` | Cả hai | Có yêu cầu hoàn, chưa hoàn xong | Đang xử lý hoàn tiền |
| `refunded` | Cả hai | Có xác nhận hoàn thực tế | Đã hoàn tiền |

`refund_requested` và `refunded` chỉ dùng sau khi chính sách hủy/hoàn được chốt. Dữ liệu Sandbox không dùng `refunded` để biểu thị tiền thật đã trả lại.

### 1.5. Tình huống thanh toán VNPay

| # | Tình huống | Điều kiện | Phản hồi cho khách | Ảnh hưởng payment | Ảnh hưởng đơn | Việc của Admin |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | Thành công | IPN hợp lệ: chữ ký đúng, `txn_ref` đúng lần thử của đơn, số tiền khớp, mã thành công | "Thanh toán thành công" **sau khi** backend xác nhận; hiển thị mã đơn | Lần thử → `succeeded`; đơn → `paid`; ghi đúng một lần | Đủ điều kiện thanh toán để sang duyệt/sản xuất | Không |
| P2 | Thất bại | IPN hợp lệ, mã không thành công | "Thanh toán chưa thành công", nút Thử lại trên chính đơn đó | Lần thử → `failed`; đơn giữ `unpaid` | Giữ đơn và lượt voucher nếu đơn còn được thử lại. Đơn chưa đủ điều kiện sản xuất | Không |
| P3 | Khách hủy | Khách hủy tại cổng | "Bạn đã hủy thanh toán", nút Thử lại | Lần thử → `cancelled`; đơn giữ `unpaid` | Như P2 | Không |
| P4 | Phản hồi chậm | Khách quay về trước khi IPN đến | "Đang chờ xác minh", trang tự kiểm tra lại từ server | Giữ `pending`; không đổi đơn theo Return URL | Giữ nguyên | Quá hạn vẫn không có IPN: tra cứu/đối soát → `expired` hoặc `needs_review` |
| P5 | IPN lặp | Cổng gửi lại IPN đã xử lý | Không ảnh hưởng | Không ghi lại, không cộng tiền; ghi event `duplicate` | Không đổi | Không |
| P6 | Sai chữ ký | Chữ ký không khớp | "Không xác minh được kết quả" | Không đổi trạng thái; ghi event `rejected` | Không đổi | Kiểm tra cấu hình hoặc nghi vấn giả mạo |
| P7 | Sai mã đơn | `txn_ref` không tồn tại/không thuộc đơn VNPay | — | Ghi event `rejected` | Không đổi | Kiểm tra nhật ký |
| P8 | Sai số tiền | Số tiền phản hồi ≠ `amount` | "Thanh toán đang được kiểm tra" | Lần thử → `needs_review` | Đơn → `needs_review`; không sản xuất | Đối soát; không sửa tổng đơn |
| P9 | Thành công sau khi đơn đã hủy/hết hiệu lực | IPN thành công hợp lệ, đơn không còn hiệu lực | Thông báo đơn cần hỗ trợ | Lần thử → `needs_review`, đối soát `pending` | **Không** tự khôi phục đơn đã hủy | Xử lý theo chính sách hủy/hoàn **[Chờ xác nhận: Huy, Quyên]** |
| P10 | Hai lần thử cùng thành công | Khách thanh toán ở hai tab | Thông báo đã thanh toán | Lần đầu `succeeded`; lần sau `needs_review` | Đơn `paid` một lần | Đối soát, hoàn khoản thừa theo chính sách được duyệt |

**Chống ghi nhận lặp** **[Đề xuất]**:
- Khóa xử lý là `txn_ref`; chỉ chuyển `pending → succeeded` trong một giao dịch CSDL có điều kiện trạng thái hiện tại là `pending`.
- Đơn đã `paid` thì từ chối tạo lần thử mới. Khi đang có lần `pending` còn hạn: dùng lại URL cũ hoặc hủy lần cũ trước khi tạo lần mới **[Chờ xác nhận: Huy – chọn một]**.
- Phản hồi cho IPN theo định dạng của VNPay (`RspCode`, `Message`); mã cụ thể lấy theo tài liệu tích hợp chính thức.

---

## 2. COD và đối soát

### 2.1. Quy tắc

| # | Quy tắc | Nhãn |
| --- | --- | --- |
| C1 | Đơn COD mới có `payment_status=unpaid` và `collection_status=not_collected`. Khi xác nhận thu đủ, service COD ghi `collection_status=collected` và chuyển `payment_status=paid`. Giao hàng thành công chỉ cập nhật vận chuyển. | Dùng chung cho đơn, thanh toán và Admin |
| C2 | COD áp dụng cho hàng bán sẵn, hàng cá nhân hóa và đơn hỗn hợp; không từ chối COD vì hàng cá nhân hóa. | [Đã xác nhận] |
| C3 | Đơn COD cá nhân hóa chưa thu vẫn đi tiếp sau khi thiết kế được duyệt và file in đạt; không yêu cầu thanh toán giả lập trước. | [Đã xác nhận] |
| C4 | Không tự ghi đã thu khi tạo đơn, duyệt, sản xuất, bàn giao vận chuyển hoặc khi trạng thái giao là `delivered`. | [Đã xác nhận] |
| C5 | Chỉ ghi đã thu khi có căn cứ xác nhận thu thực tế; người được phân quyền xác nhận, kèm số tiền thực thu, thời điểm, người xác nhận và căn cứ. | [Đã xác nhận] chỉ ghi khi có căn cứ; các trường ghi nhận [Đề xuất]; vai trò [Chờ xác nhận: Quang] |
| C6 | Giao thất bại hoặc chưa giao không có nghĩa đã thu. | [Đã xác nhận] |
| C7 | Số thực thu khác số phải thu → ghi `mismatch`, đơn `needs_review`; không sửa tổng đơn. Cách xử lý chênh lệch chờ chính sách. | [Đề xuất] |
| C8 | Xác nhận thu không hoàn tác bằng ghi đè; sửa sai bằng bản ghi điều chỉnh có lý do để giữ lịch sử. | [Đề xuất] |

### 2.2. Trường dữ liệu thu COD

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `cod_id` | Khóa nội bộ | số nguyên | Có | Duy nhất | `501` |
| `order_id` | Đơn COD | khóa ngoại | Có | Duy nhất mỗi đơn; đơn có `payment_method = COD` | `1204` |
| `amount_to_collect` | Số tiền phải thu | số nguyên VND | Có | Lấy từ `amount_due` của đơn | `249000` |
| `collection_status` | Tình trạng thu | enum | Có | `not_collected`, `collected`, `mismatch`, `not_collectable` (giao thất bại/hủy) | `not_collected` |
| `collected_amount` | Số tiền thực thu | số nguyên VND | Khi `collected`/`mismatch` | ≥ 0 | `249000` |
| `collected_at` | Thời điểm thu thực tế | ngày giờ | Khi `collected`/`mismatch` | Không ở tương lai, không trước thời điểm giao | `2026-12-12T08:30:00Z` |
| `confirmed_by` | Người xác nhận | khóa ngoại | Khi xác nhận | Có quyền xác nhận thu | `admin01` |
| `confirmed_at` | Lúc xác nhận trên hệ thống | ngày giờ | Khi xác nhận | Tự ghi | `2026-12-12T09:00:00Z` |
| `evidence_ref` | Căn cứ: mã đối soát, số biên nhận | chuỗi ≤ 255 | Khi xác nhận | Không rỗng **[Đề xuất]** | `BB-0012` |
| `note` | Ghi chú chênh lệch | chuỗi | Khi `mismatch` | Bắt buộc có nội dung | `Khách trả thiếu 10.000đ` |

**Cách xác nhận thu COD** **[Đề xuất, chờ xác nhận: Huy – Q10]**:
- Phương án A: Admin xác nhận thủ công trên chi tiết đơn **sau khi** trạng thái giao là `delivered`, bắt buộc nhập số thực thu và căn cứ.
- Phương án B: lấy kết quả đối soát từ đơn vị vận chuyển; chỉ áp dụng nếu nhóm quyết định tích hợp hãng vận chuyển.

---

## 3. Phí giao hàng và dữ liệu vận chuyển

### 3.1. Căn cứ hiện có

- Nhóm chưa có biểu phí giao hàng được duyệt. `REQUIREMENTS.md` (Q10) xác định dùng bảng phí do nhóm duyệt, không bắt buộc API hãng vận chuyển; mức phí, vùng, cách thu COD và xử lý giao thất bại còn cần chốt.
- Danh mục sản phẩm chưa có trọng lượng và kích thước đóng gói. Khung tranh (ID 4), Scrapbook kèm chân đế (ID 6) và Combo hai thành phần (ID 8) có thể ảnh hưởng đến đóng gói.
- Giá sản phẩm hiện hiển thị chưa được duyệt nên không dùng làm căn cứ cho ngưỡng miễn phí vận chuyển.

Vì vậy, mục 3.2 chỉ đưa **phương án và cấu trúc bảng phí chờ quyết định**, không phải biểu phí chính thức, và không có con số.

### 3.2. Phương án bảng phí

| Phương án | Nội dung | Ưu điểm | Hạn chế |
| --- | --- | --- | --- |
| 1. Theo vùng | Phân vùng: Z1 nội thành nơi gửi hàng; Z2 ngoại thành cùng tỉnh; Z3 khác tỉnh/thành | Dễ tính, dễ kiểm thử, không phụ thuộc cân nặng | Chưa phản ánh hàng cồng kềnh |
| 2. Theo vùng + phụ phí hàng cồng kềnh | Như phương án 1, cộng phụ phí khi đơn có ID 4, ID 6 hoặc ID 8 | Sát chi phí đóng gói hơn | Cần quy cách đóng gói từ Kim Anh/Vanh |
| 3. Đồng giá toàn quốc | Một mức phí cho mọi địa chỉ | Đơn giản nhất | Ít sát thực tế |

Quyết định cần Huy (leader) chốt: phương án áp dụng; tỉnh/thành gửi hàng; mức phí và phụ phí; có ngưỡng miễn phí hay không (chỉ sau khi giá sản phẩm được duyệt); phí theo đơn hay theo kiện; voucher có áp dụng lên phí không (đề xuất trong đặc tả voucher: không giảm phí giao hàng).

**Cấu trúc bảng phí** **[Đề xuất, chờ xác nhận: Yến]** – dùng được cho Quyên khi mức phí được duyệt:

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `zone_code`, `zone_name` | Mã và tên vùng giao hàng | chuỗi | Có | Thuộc danh sách vùng đã duyệt | `Z3`, `Khác tỉnh/thành` |
| `condition` | Điều kiện áp dụng (quy tắc so khớp tỉnh/phường) | chuỗi/JSON | Có | Các vùng không chồng lấn | `{"same_province": false}` |
| `fee` | Mức phí | số nguyên VND | Có | ≥ 0; **chỉ nhập giá trị đã duyệt** | [Chờ duyệt] |
| `surcharge` | Phụ phí (nếu chọn phương án 2) và điều kiện áp dụng | số nguyên VND + điều kiện | Không | Chỉ khi được duyệt | [Chờ duyệt] |
| `free_threshold` | Ngưỡng miễn phí | số nguyên VND | Không | Chỉ khi được duyệt | [Chờ duyệt] |
| `effective_from`, `effective_to` | Thời gian hiệu lực | ngày giờ | Có / Không | Không chồng thời gian cho cùng vùng | [Chờ duyệt] |
| `approval_status` | Trạng thái phê duyệt | enum | Có | `draft`, `approved`, `retired`; chỉ `approved` được dùng tính phí | `draft` |
| `approved_by`, `approved_at` | Người và thời điểm phê duyệt | khóa ngoại, ngày giờ | Khi `approved` | | [Chờ duyệt] |
| `rate_version` | Phiên bản bảng phí | chuỗi | Có | Tăng khi thay đổi | `v1` |
| `updated_by`, `updated_at` | Người và thời điểm cập nhật | khóa ngoại, ngày giờ | Có | | |

**Quy tắc sử dụng** **[Đề xuất]**:
- Bảng phí nằm ở backend; checkout chỉ gọi API báo phí, không giữ bảng phí riêng.
- Kết quả báo phí gồm `zone_code`, `fee`, `rate_version`, hoặc lý do không tính được (thiếu địa chỉ, ngoài vùng phục vụ).
- Khi tạo đơn, phí được lưu snapshot (`shipping_fee`, `shipping_zone`, `rate_version`); thay đổi bảng phí sau đó không ảnh hưởng đơn cũ. Quyên dùng `shipping_fee` để tính tổng.
- Đổi địa chỉ trước khi đặt hàng thì phải báo phí lại.

### 3.3. Dữ liệu người nhận (snapshot trong đơn)

Vận chuyển đọc bản lưu của đơn do Quyên ghi. Dùng chung `recipient_phone`, `address_detail` và quy tắc `district` tùy chọn theo [đặc tả checkout](quyen-gio-hang-don-hang.md#2-đơn-và-chi-tiết-đơn).

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `recipient_name` | Họ tên người nhận | chuỗi ≤ 100 | Có | Không rỗng | `Nguyễn Văn A` |
| `recipient_phone` | Số điện thoại | chuỗi | Có | 10 chữ số, bắt đầu bằng `0` | `0900000000` |
| `province` | Tỉnh/thành | mã/chuỗi | Có | Thuộc danh mục hành chính | `TP. Hồ Chí Minh` |
| `district` | Quận/huyện | mã/chuỗi | Không | Lưu khi nguồn địa chỉ có cấp quận/huyện, dùng NULL khi không có | — |
| `ward` | Phường/xã | mã/chuỗi | Có | Thuộc tỉnh đã chọn | `Phường Bến Nghé` |
| `address_detail` | Số nhà, đường | chuỗi ≤ 255 | Có | Không rỗng | `12 Đường A` |
| `delivery_note` | Ghi chú giao hàng | chuỗi ≤ 255 | Không | Lọc ký tự nguy hiểm (XSS) | `Gọi trước khi giao` |
| `address_snapshot_at` | Thời điểm chụp địa chỉ vào đơn | ngày giờ | Có | Bằng thời điểm tạo đơn | |

Sửa địa chỉ trong sổ địa chỉ tài khoản không thay đổi địa chỉ của đơn đã đặt.

### 3.4. Dữ liệu vận chuyển

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `shipment_id` | Khóa | số nguyên | Có | Duy nhất | `7001` |
| `order_id` | Đơn | khóa ngoại | Có | | `1204` |
| `status` | Trạng thái giao | enum | Có | Xem 3.5 | `ready_to_ship` |
| `carrier` | Đơn vị vận chuyển | chuỗi | Không | **Chưa chọn hãng**; để trống hoặc `manual` đến khi Huy quyết định | — |
| `tracking_code` | Mã vận đơn | chuỗi ≤ 50 | Không | Nhập khi có; không tạo mã giả | — |
| `shipped_at` | Thời điểm bàn giao đơn vị giao | ngày giờ | Khi `shipping` | | |
| `delivered_at` | Thời điểm giao thành công | ngày giờ | Khi `delivered` | ≥ `shipped_at` | |
| `attempt_count` | Số lần giao đã thử | số nguyên | Có | ≥ 0 | `1` |
| `updated_by`, `updated_at` | Người và thời điểm cập nhật | khóa ngoại, ngày giờ | Có | Mỗi lần đổi trạng thái ghi một dòng lịch sử | `admin01` |

**Lịch sử giao thất bại** (`delivery_attempts`) **[Đề xuất]**: `attempt_no`, `attempted_at`, `failure_reason` (không liên lạc được, khách từ chối nhận, sai địa chỉ, khách hẹn lại, hàng hư hỏng, khác), `next_action` (giao lại, liên hệ khách, chờ quyết định hoàn hàng), `recorded_by`.

Phương án cập nhật **[Đề xuất, chờ xác nhận: Huy]**: Admin cập nhật thủ công. Đây không phải theo dõi thời gian thực và không phải tích hợp hãng vận chuyển.

### 3.5. Trạng thái vận chuyển dùng chung

Bản tích hợp dùng năm mã `not_ready`, `ready_to_ship`, `shipping`, `delivered`, `delivery_failed`. Các mã hoàn hàng ở cuối bảng được giữ làm đầu vào cho quy trình hoàn hàng.

| Mã | Nghĩa | Chuyển từ | Người cập nhật | Ghi chú |
| --- | --- | --- | --- | --- |
| `not_ready` | Chưa đến bước giao | — | Hệ thống | Mặc định khi tạo đơn |
| `ready_to_ship` | Đã đóng gói, chờ bàn giao | `not_ready` | Admin | Sau khi sản xuất xong |
| `shipping` | Đã bàn giao đơn vị giao | `ready_to_ship`, `delivery_failed` | Admin | |
| `delivered` | Giao thành công | `shipping` | Admin | Không tự đổi COD thành đã thu |
| `delivery_failed` | Lần giao thất bại | `shipping` | Admin | Bắt buộc lý do |
| `returning`, `returned` | Hàng đang/đã hoàn về cửa hàng | `delivery_failed` | Admin | Chỉ dùng khi quy trình hoàn hàng được chốt |

### 3.6. Nhóm trạng thái và quyền cập nhật

| Nhóm | Chủ nghiệp vụ | Chủ schema | Được cập nhật bởi |
| --- | --- | --- | --- |
| Trạng thái đơn | Quyên | Huy | Hệ thống/Admin theo quy tắc của Quyên |
| Duyệt thiết kế | Cường (phối hợp Vanh) | Huy | Admin |
| Lần thanh toán | Vũ Huy | Huy | **Chỉ** service VNPay (IPN); Admin chỉ ghi đối soát |
| Thanh toán của đơn | Vũ Huy | Huy | Service thanh toán/COD |
| Vận chuyển | Vũ Huy | Huy | Admin (màn hình do Cường ghép) |
| Thu COD | Vũ Huy | Huy | Vai trò được phân quyền xác nhận thu **[Chờ xác nhận: Quang]** |

**Điều kiện thanh toán để chuyển sản xuất**: đơn `VNPAY` cần `payment_status=paid` đã được backend xác nhận. Đơn `COD` hợp lệ có thể đi tiếp khi `payment_status=unpaid` và `collection_status=not_collected`. Cả hai trường hợp đều phải đáp ứng điều kiện duyệt thiết kế và file in.

---

## 4. Yêu cầu giao diện và thông báo

Các yêu cầu dưới đây là đầu vào cho người thiết kế và lập trình màn hình; tài liệu không khẳng định các màn hình đã được thiết kế hoặc triển khai.

### 4.1. Checkout (Quyên làm giao diện; phần thanh toán/phí gọi API do Vũ Huy đặc tả)

| Thành phần | Yêu cầu |
| --- | --- |
| Người nhận và địa chỉ | Các trường mục 3.3; báo lỗi tại từng trường |
| Phí giao hàng | Sau khi chọn địa chỉ → gọi báo phí; hiển thị phí do backend trả. Lỗi: "Chưa hỗ trợ giao tới khu vực này" / "Không tính được phí, vui lòng thử lại" |
| Tổng tiền | Tạm tính, phụ thu, giảm giá, phí, tổng phải trả do backend xác nhận; có thay đổi so với giỏ thì yêu cầu khách xác nhận lại |
| Phương thức thanh toán | "Thanh toán khi nhận hàng (COD)" / "VNPay (môi trường thử nghiệm)"; không chặn COD cho hàng cá nhân hóa |
| Nút đặt hàng | COD: "Đặt hàng"; VNPay: "Đặt hàng và thanh toán". Khóa nút và hiện "Đang xử lý…" để chống gửi lặp |
| Xác nhận COD | "Đặt hàng thành công. Bạn sẽ thanh toán khi nhận hàng." Trạng thái thanh toán hiển thị "Chưa thu", không hiển thị "Đã thanh toán" |
| VNPay | Chuyển sang URL do backend tạo; lỗi tạo URL → "Không tạo được yêu cầu thanh toán", đơn vẫn còn, có nút thử lại |

### 4.2. Kết quả thanh toán (payment result) – chỉ đọc kết quả từ server

| Trường hợp | Thông báo | Thông tin hiển thị | Hành động |
| --- | --- | --- | --- |
| Thành công đã xác minh | "Thanh toán thành công" (nhãn Sandbox) | Mã đơn, số tiền, thời điểm, mã tham chiếu | Xem đơn hàng / Tiếp tục mua sắm |
| Thất bại | "Thanh toán chưa thành công" | Mã đơn, lý do ngắn | Thử thanh toán lại / Xem đơn |
| Khách hủy | "Bạn đã hủy thanh toán" | Mã đơn | Thử thanh toán lại / Xem đơn |
| Chờ xác minh | "Đang xác minh thanh toán…" | Mã đơn; tự kiểm tra lại | Kiểm tra lại / Xem đơn |
| Cần đối soát | "Thanh toán đang được kiểm tra" | Mã đơn; hướng dẫn liên hệ hỗ trợ | Xem đơn / Liên hệ hỗ trợ |

Không hiển thị secret, chữ ký, tham số thô của cổng hoặc thông tin thẻ.

### 4.3. Admin (Cường ghép bố cục; nghiệp vụ gọi service thanh toán/vận chuyển)

| Khu vực | Thông tin | Thao tác | Điều kiện |
| --- | --- | --- | --- |
| Lịch sử thanh toán | Các lần thử: mã tham chiếu, số tiền, môi trường, trạng thái, thời điểm, mã cổng, kết quả chữ ký, đối soát | Ghi chú và kết luận đối soát | Không sửa tay số tiền hoặc trạng thái thành công |
| Thu COD | Số phải thu, trạng thái, số thực thu, người/thời điểm xác nhận, căn cứ | Xác nhận đã thu | Chỉ khi `delivered`; chỉ vai trò có quyền; sửa sai bằng điều chỉnh có lý do |
| Vận chuyển | Trạng thái, đơn vị giao (nếu có), mã vận đơn | Cập nhật trạng thái theo 3.5, nhập mã vận đơn | Không nhảy bước |
| Giao thất bại | Các lần giao, lý do, hướng xử lý | Ghi nhận lần giao thất bại | Bắt buộc lý do |
| Lịch sử thao tác | Người, thời điểm, giá trị trước/sau của mỗi thay đổi | Chỉ xem | Không xóa |
| Cảnh báo đối soát | Đơn `needs_review`, COD `mismatch`, lần thử quá hạn không có IPN | Lọc danh sách | |

Dashboard tách VNPay Sandbox, COD đã thu và COD chờ thu theo định nghĩa chỉ số của Cường; không cộng Sandbox vào tiền thu thực tế.

---

## 5. Cấu hình VNPay Sandbox

### 5.1. Bảng tình trạng sẵn sàng tích hợp

Phân loại tình trạng: **Có biến, chưa có giá trị** – tên biến đã có trong `backend/.env.example` của repository; **Chưa có biến** – chưa có tên biến trong cấu hình mẫu; **Chưa xác minh** – không tìm thấy thông tin trong tài liệu nhóm, chưa kết luận là không tồn tại.

| Hạng mục | Tình trạng | Người cung cấp | Người cấu hình | Ghi chú |
| --- | --- | --- | --- | --- |
| Tài khoản merchant VNPay Sandbox | Chưa xác minh | Vũ Huy (đăng ký/kiểm tra); Huy xác nhận dùng chung | — | Thông tin đăng nhập không ghi vào tài liệu |
| TMN Code (`VNPAY_TMN_CODE`) | Có biến, chưa có giá trị | Vũ Huy, sau khi có tài khoản | Yến (cấu hình môi trường) | |
| Hash Secret (`VNPAY_HASH_SECRET`) | Có biến, chưa có giá trị | Vũ Huy, chuyển riêng cho người cấu hình | Yến / Huy | Không commit, không ghi vào tài liệu, log |
| Payment URL (endpoint Sandbox) | Chưa có biến | Vũ Huy (theo tài liệu VNPay) | Yến | Tên biến đề xuất `VNPAY_PAYMENT_URL` **[Chờ xác nhận: Yến]** |
| Return URL (`VNPAY_RETURN_URL`) | Đã có đường dẫn API, cần URL môi trường | Huy bàn URL HTTPS | Yến cấu hình, Vũ Huy kiểm tra | Dùng URL đầy đủ của `GET /api/payments/vnpay/return` theo [hợp đồng API](../api/README.md). |
| IPN URL (`VNPAY_IPN_URL`) | Đã có đường dẫn API, cần URL môi trường | Huy bàn URL HTTPS | Yến cấu hình, Vũ Huy kiểm tra | Dùng URL đầy đủ của `GET /api/payments/vnpay/ipn` theo [hợp đồng API](../api/README.md). Thử callback trên đúng môi trường Sandbox. |
| `APP_BASE_URL` | Có biến, chưa có giá trị; chưa xác minh đã được cung cấp | Huy | Yến | Cần có trước khi đăng ký Return/IPN URL |
| Thời hạn URL thanh toán | Chưa chốt | Huy | Vũ Huy | Quyết định giá trị `expires_at` |
| Cách tra cứu khi không nhận IPN | Chưa chốt | Vũ Huy đề xuất, Huy duyệt | Vũ Huy | Đối soát thủ công hoặc API truy vấn của cổng |
| Phiên bản API VNPay | Chưa chốt | Vũ Huy đối chiếu tài liệu chính thức | — | |
| Kiểm thử giao dịch gắn với đơn hoàn chỉnh | Chưa thực hiện | Vũ Huy, Quyên | — | Cần API tạo đơn và cấu hình môi trường tích hợp tương ứng |

Ví dụ cấu hình chỉ dùng placeholder:

```env
VNPAY_TMN_CODE=<ma-website-sandbox>
VNPAY_HASH_SECRET=<khong-commit-gia-tri-that>
VNPAY_PAYMENT_URL=<endpoint-sandbox>          # tên biến đề xuất, chờ Yến
VNPAY_RETURN_URL=<APP_BASE_URL>/api/payments/vnpay/return
VNPAY_IPN_URL=<APP_BASE_URL>/api/payments/vnpay/ipn
```

---

## 6. Đầu mối phối hợp

| Đầu mối | Nội dung cần phối hợp |
| --- | --- |
| Huy (leader) | Phương án và mức phí; URL môi trường; thời hạn URL thanh toán; cách xử lý lần thử đang chờ và tra cứu khi thiếu IPN; quy trình xác nhận thu COD và giao thất bại (Q10); chính sách hủy, hoàn, thanh toán đến muộn (Q11) |
| Yến | Tên bảng/trường/kiểu dữ liệu; tên biến Payment URL; đường dẫn Return/IPN; danh mục địa giới; cấu hình môi trường |
| Quyên | Snapshot đơn (`amount_due`, `shipping_fee`, địa chỉ); số tiền phải thu; dùng phí để tính tổng; trạng thái và điều kiện hủy đơn |
| Cường | Tên trạng thái chính thức (thanh toán, vận chuyển, thu COD); màn hình Admin; quyền cập nhật trên Admin |
| Quang | Vai trò được xác nhận thu COD và đối soát; ca kiểm thử từ P1–P10, C1–C8 |
| Kim Anh, Vanh | Quy cách đóng gói (cho phương án phí 2); file in gắn đúng phiên bản đã duyệt |

## 7. Tài liệu kỹ thuật liên quan

Đường dẫn tương đối tính từ vị trí tệp `docs/giai-doan-1/` trong repository.

- [REQUIREMENTS.md](../../REQUIREMENTS.md) – FR-PAY-01–03, FR-SHP-01–02, FR-ORD-05–06, FR-ADM-06, Q10, Q11.
- [business-workflow.md](../business-workflow.md) – BW-01, ngoại lệ E05, E08, E09, E15.
- Bản đồ tệp theo module: [payments](../architecture/modules/payments.md), [shipping](../architecture/modules/shipping.md), [payment-result](../architecture/modules/payment-result.md), [checkout](../architecture/modules/checkout.md).
