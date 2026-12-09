# ĐẶC TẢ THANH TOÁN, COD, PHÍ VÀ VẬN CHUYỂN – MEMORIA LAB

Người phụ trách nghiệp vụ: **Vũ Huy**. Người điều phối và chốt quyết định: **Huy (leader)**.

## 0. Mục đích, phạm vi và nguyên tắc

**Mục đích.** Tài liệu quy định phương thức thanh toán, các lần giao dịch, việc thu tiền khi giao hàng (COD – Cash on Delivery), phí giao hàng, dữ liệu vận chuyển, yêu cầu giao diện liên quan và cấu hình VNPay Sandbox. Đây là căn cứ để Yến thiết kế dữ liệu, Quyên tính tổng tiền và xây dựng checkout, Cường xây dựng màn hình quản trị, Quang lập ca kiểm thử và phân quyền.

**Phạm vi.**

| Thuộc tài liệu này | Không thuộc tài liệu này |
| --- | --- |
| Nghiệp vụ payment, payment attempt, thu COD, shipment; khảo sát giá tham khảo, đề xuất và bàn giao biểu phí giao hàng | Schema/migration (Yến), đơn hàng và tổng tiền (Quyên), bảng trạng thái chính thức và Admin (Cường), xác thực/phân quyền (Quang), Studio và file in (Vanh), dữ liệu sản phẩm (Kim Anh) |
| Tình huống thành công, thất bại, hủy, chậm, lặp, sai dữ liệu | Chọn hãng vận chuyển, ký hợp đồng và tích hợp API vận chuyển; phê duyệt biểu phí (thuộc Huy – leader) |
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
| `amount_due` | Số tiền phải trả (snapshot do Quyên tính) | số nguyên VND | Có | ≥ 0; phần thanh toán không tự tính lại tổng | `278000` |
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

### 1.4. Trạng thái đề xuất

Tên chính thức **[Chờ xác nhận: Cường, Yến]**.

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
| `unpaid` | VNPay | Chưa có lần thanh toán hợp lệ | Chưa thanh toán |
| `paid` | VNPay | Có đúng một lần `succeeded` | Đã thanh toán (Sandbox) |
| `cod_pending` | COD | Chưa có xác nhận thu | Thanh toán khi nhận hàng – chưa thu |
| `cod_collected` | COD | Đã xác nhận thu đủ | Đã thanh toán khi nhận hàng |
| `needs_review` | Cả hai | Cần đối soát | Đang kiểm tra thanh toán |
| `refund_requested` | Cả hai | Có yêu cầu hoàn, chưa hoàn xong | Đang xử lý hoàn tiền |
| `refunded` | Cả hai | Có xác nhận hoàn thực tế | Đã hoàn tiền |

`refund_requested` và `refunded` chỉ dùng sau khi chính sách hủy/hoàn được chốt. Dữ liệu Sandbox không dùng `refunded` để biểu thị tiền thật đã trả lại.

### 1.5. Tình huống thanh toán VNPay

| # | Tình huống | Điều kiện | Phản hồi cho khách | Ảnh hưởng payment | Ảnh hưởng đơn | Việc của Admin |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | Thành công | IPN hợp lệ: chữ ký đúng, `txn_ref` đúng lần thử của đơn, số tiền khớp, mã thành công | "Thanh toán thành công" **sau khi** backend xác nhận; hiển thị mã đơn | Lần thử → `succeeded`; đơn → `paid`; ghi đúng một lần | Đủ điều kiện thanh toán để sang duyệt/sản xuất | Không |
| P2 | Thất bại | IPN hợp lệ, mã không thành công | "Thanh toán chưa thành công", nút Thử lại trên chính đơn đó | Lần thử → `failed`; đơn giữ `unpaid` | Không tự hủy đơn; chưa đủ điều kiện sản xuất | Không |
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
| C1 | Đặt đơn COD không có nghĩa đã thu tiền; đơn COD mới ở tình trạng chưa thu (mã đề xuất `cod_pending`). | [Đã xác nhận] nguyên tắc; mã trạng thái [Đề xuất] |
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

**Căn cứ trong tài liệu nhóm**

- `REQUIREMENTS.md` (Q10): dùng bảng phí do nhóm duyệt, không bắt buộc tích hợp API hãng vận chuyển; mức phí, vùng, cách thu COD và xử lý giao thất bại còn cần chốt **[Đã xác nhận]**.
- Báo cáo nhóm (mục 2.6.3) ghi phí giao hàng **tạm tính 30.000 đồng/đơn**, sẽ cập nhật theo quy định vận chuyển chính thức. Đây là con số tạm để mô tả quy trình, **không phải mức phí đã được Huy (leader) phê duyệt**.
- Danh mục sản phẩm chưa có trọng lượng và kích thước đóng gói. Khung tranh (ID 4), Scrapbook kèm chân đế (ID 6) và Combo hai thành phần (ID 8) có thể ảnh hưởng đến đóng gói, nhưng chưa có số liệu để định lượng.
- Giá sản phẩm hiện hiển thị chưa được duyệt, nên không dùng làm căn cứ cho ngưỡng miễn phí vận chuyển.

**Nơi gửi hàng.** TP. Hồ Chí Minh, theo thông tin do người phụ trách cung cấp (không lấy từ báo cáo). Địa chỉ lấy hàng cụ thể (phường/xã, số nhà) chưa được cung cấp **[Chờ xác nhận: Huy]**; tài liệu không tự đặt địa chỉ kho.

**Danh mục địa giới.** Phân vùng dùng danh mục **34 đơn vị hành chính cấp tỉnh hiện hành** (sau sắp xếp năm 2025), không dùng danh mục 63 tỉnh/thành cũ. Văn bản và danh mục mã chính thức do Yến đối chiếu khi tạo dữ liệu **[Chờ xác nhận: Yến]**.

**Giá tham khảo công khai của hãng vận chuyển** (đọc trên trang công khai ngày 08/12/2026; đơn vị VNĐ, đã gồm VAT theo công bố của hãng):

| Tuyến (gửi từ TP.HCM) | GHTK – Express | GHN – Hàng nhẹ |
| --- | --- | --- |
| Nội tỉnh TP.HCM | Phường 22.000 / xã 30.000 (đến 3 kg) | Nội thành 21.000 / ngoại thành 29.000 (0–3 kg) |
| Đến các tỉnh miền Nam | Phường 30.000 / xã 35.000 (0,5 kg) | Nội vùng 29.000 / 34.000 (0,5 kg) |
| Đến miền Trung, miền Bắc | Liên miền gần 30.000 / 37.000; liên miền xa 32.000 / 40.000 (0,5 kg) | Liên vùng 29.000 / 39.000 (0,5 kg) |
| Khối lượng tiếp theo | +2.500 đến +5.000 mỗi 0,5 kg | +2.500 đến +5.000 mỗi 0,5 kg |
| Phụ phí xăng dầu | Trang công bố ghi 5,5% cước | 10% cước (áp dụng từ 20/03/2026) |

Nguồn:
- GHTK: <https://ghtk.vn/dich-vu-giao-hang/giao-hang-tan-noi-express/bang-gia-dich-vu-express-ap-dung-tu-01-12-2025/>. Tiêu đề nội dung trang ghi "Áp dụng từ 12h ngày 04/12/2026", khác với ngày trong đường dẫn.
- GHN: <https://ghn.vn/pages/dich-vu-giao-hang>; phụ phí xăng dầu: <https://ghn.vn/pages/bang-gia-moi-sieu-tiet-kiem>.

Lưu ý khi dùng số liệu khảo sát:
- Đây là **giá niêm yết tham khảo**, chỉ dùng để đề xuất mức phí. Nhóm **chưa ký hợp đồng** với GHTK hoặc GHN và **chưa chọn hãng vận chuyển**.
- Giá có thể thay đổi; mức phụ phí xăng dầu ghi nhận trên trang có thể khác với số liệu khảo sát trước đó.
- Phí chuyển tiền thu hộ COD, phụ phí xăng dầu, phí giao lại và phí đổi địa chỉ của hãng là chi phí vận hành của cửa hàng; **không cộng vào phí giao hàng hiển thị ở checkout**.
- Hàng cồng kềnh được hãng tính theo khối lượng quy đổi từ kích thước; nhóm chưa có kích thước đóng gói để áp dụng.

### 3.2. Phương án bảng phí và biểu phí đề xuất

**So sánh phương án**

| Phương án | Nội dung | Ưu điểm | Hạn chế |
| --- | --- | --- | --- |
| 1. Theo vùng | Ba vùng theo khoảng cách từ nơi gửi TP.HCM: Z1 TP.HCM; Z2 các tỉnh/thành miền Nam khác TP.HCM; Z3 miền Trung và miền Bắc | Dễ tính, dễ kiểm thử; không cần cân nặng; cùng cấu trúc nội tỉnh – nội miền – liên miền của bảng giá hãng | Không phản ánh chênh lệch cân nặng, kích thước |
| 2. Theo vùng + phụ phí hàng cồng kềnh | Như phương án 1, cộng phụ phí cố định khi đơn có ID 4, ID 6 hoặc ID 8 | Sát chi phí đóng gói hơn | Chưa có quy cách đóng gói, trọng lượng, kích thước để định mức phụ phí |
| 3. Đồng giá toàn quốc | Một mức phí cho mọi địa chỉ | Đơn giản nhất | Một mức thấp không đủ bù chi phí tuyến xa; một mức cao làm khách nội thành chịu phí quá cao |

**Phương án đề xuất: Phương án 1 – theo vùng** **[Đề xuất, chờ phê duyệt: Huy]**. Lý do:
- Đúng hướng Q10: bảng phí do nhóm duyệt, backend tự tính, không phụ thuộc API hãng vận chuyển.
- Phù hợp dữ liệu hiện có: chỉ cần tỉnh/thành của người nhận; không đòi hỏi trọng lượng, kích thước mà danh mục sản phẩm chưa có.
- Cấu trúc ba vùng tương ứng với cách hãng vận chuyển chia tuyến (nội tỉnh, nội miền, liên miền), nên mức phí đề xuất có thể đối chiếu trực tiếp với giá tham khảo ở mục 3.1.
- Dễ kiểm thử: mỗi vùng một mức phí, kết quả xác định theo tỉnh/thành.

Không chọn phương án 2 vì chưa có dữ liệu đóng gói để định mức phụ phí; đặt một khoản phụ phí cố định theo ID 4/6/8 khi chưa có số liệu là tự đặt con số. Không chọn phương án 3 vì một mức đồng giá hoặc không đủ bù chi phí tuyến Z3, hoặc làm khách tại TP.HCM chịu phí cao hơn mức hợp lý.

**Biểu phí đề xuất**

| Vùng | Phạm vi | Phí đề xuất / đơn | Đối chiếu giá tham khảo (mục 3.1) |
| --- | --- | --- | --- |
| Z1 | TP. Hồ Chí Minh | 30.000 VNĐ | Nội tỉnh: GHTK 22.000–30.000; GHN 21.000–29.000 |
| Z2 | Các tỉnh/thành miền Nam khác TP.HCM | 35.000 VNĐ | GHTK 30.000–35.000; GHN 29.000–34.000 |
| Z3 | Các tỉnh/thành miền Trung và miền Bắc | 40.000 VNĐ | GHTK 30.000–40.000; GHN 29.000–39.000 |

Trạng thái biểu phí:
- Mức phí trên là **đề xuất**, trạng thái `draft`. Được dùng làm dữ liệu cho phát triển và kiểm thử; **chưa phải phí vận hành chính thức** cho đến khi Huy (leader) phê duyệt.
- Phí áp dụng cho **đơn tiêu chuẩn**, tính **một lần cho mỗi đơn**, không nhân theo số sản phẩm.
- Mức 30.000đ/đơn trong báo cáo vẫn là số tạm; biểu phí trên thay thế số tạm đó khi được phê duyệt.

**Phân vùng theo 34 tỉnh/thành** **[Đề xuất, chờ xác nhận: Huy; danh mục mã: Yến]**

| Vùng | Tỉnh/thành |
| --- | --- |
| Z1 | TP. Hồ Chí Minh |
| Z2 (7) | Đồng Nai, Tây Ninh, Cần Thơ, Vĩnh Long, Đồng Tháp, Cà Mau, An Giang |
| Z3 (26) | Hà Nội, Huế, Hải Phòng, Đà Nẵng, Lai Châu, Điện Biên, Sơn La, Lạng Sơn, Quảng Ninh, Cao Bằng, Tuyên Quang, Lào Cai, Thái Nguyên, Phú Thọ, Bắc Ninh, Hưng Yên, Ninh Bình, Thanh Hóa, Nghệ An, Hà Tĩnh, Quảng Trị, Quảng Ngãi, Gia Lai, Đắk Lắk, Khánh Hòa, Lâm Đồng |

- Lâm Đồng (sau sáp nhập gồm cả địa bàn Bình Thuận, Đắk Nông cũ) tạm xếp Z3 theo vùng Tây Nguyên **[Chờ xác nhận: Huy]**.
- Không xác định được tỉnh/thành (thiếu dữ liệu, mã không có trong danh mục) → API báo phí trả **lý do không tính được**, không tự đoán vùng và không lấy mức mặc định.

**Hàng cồng kềnh**
- Không có phụ phí cồng kềnh cố định. Không tự cộng phụ phí khi đơn có ID 4, ID 6 hoặc ID 8; không đặt các mức như 5.000đ hay 10.000đ khi chưa có số liệu.
- Đơn vượt quy cách tiêu chuẩn được báo phí riêng thủ công và thống nhất với khách **trước khi xác nhận đơn**. Tiêu chí "vượt quy cách" cần quy cách đóng gói từ Kim Anh, Vanh **[Chờ xác nhận: Huy]**.
- Trường `surcharge` giữ `0` hoặc `null`.

**Miễn phí vận chuyển**
- Không áp dụng miễn phí vận chuyển. `free_threshold = null`; không đặt ngưỡng khi giá sản phẩm chưa được duyệt.
- Không thay đổi quy tắc voucher của Cường. Việc voucher có giảm phí giao hàng hay không theo đặc tả voucher.

**Cấu trúc bảng phí** **[Đề xuất, chờ xác nhận: Yến]**

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Giá trị đề xuất |
| --- | --- | --- | --- | --- | --- |
| `zone_code`, `zone_name` | Mã và tên vùng giao hàng | chuỗi | Có | Thuộc danh sách vùng | `Z1`/`Z2`/`Z3` |
| `condition` | Danh sách mã tỉnh/thành thuộc vùng | chuỗi/JSON | Có | Mỗi tỉnh/thành thuộc đúng một vùng; không chồng lấn | Theo bảng phân vùng |
| `fee` | Mức phí mỗi đơn | số nguyên VND | Có | ≥ 0 | `30000` / `35000` / `40000` |
| `surcharge` | Phụ phí | số nguyên VND | Không | Không dùng phụ phí cố định | `0` hoặc `null` |
| `free_threshold` | Ngưỡng miễn phí | số nguyên VND | Không | Không áp dụng | `null` |
| `effective_from`, `effective_to` | Thời gian hiệu lực | ngày giờ | Có / Không | Không chồng thời gian cho cùng vùng | Ghi khi được phê duyệt |
| `approval_status` | Trạng thái phê duyệt | enum | Có | `draft`, `approved`, `retired`; vận hành chính thức chỉ dùng `approved` | `draft` |
| `approved_by`, `approved_at` | Người và thời điểm phê duyệt | khóa ngoại, ngày giờ | Khi `approved` | Chỉ ghi khi Huy phê duyệt thực tế | để trống |
| `rate_version` | Phiên bản bảng phí | chuỗi | Có | Tăng khi thay đổi | `v1` |
| `updated_by`, `updated_at` | Người và thời điểm cập nhật | khóa ngoại, ngày giờ | Có | | |

**Bàn giao cho Quyên (tính tổng và checkout)** **[Đề xuất]**
1. Checkout dùng phí do backend trả về từ API báo phí; kết quả gồm `zone_code`, `fee`, `rate_version`, hoặc lý do không tính được.
2. Phí giao hàng tính một lần cho mỗi đơn.
3. Backend tính phí; frontend không giữ bảng phí riêng và không tự tính.
4. Khi tạo đơn, lưu snapshot `shipping_fee`, `shipping_zone`, `rate_version`; Quyên dùng `shipping_fee` để tính tổng.
5. Đổi địa chỉ trước khi đặt hàng thì gọi báo phí lại.
6. Thay đổi bảng phí sau khi đặt không làm thay đổi đơn đã đặt.
7. Biểu phí đề xuất chỉ trở thành phí chính thức sau khi Huy (leader) phê duyệt.

### 3.3. Dữ liệu người nhận (snapshot trong đơn)

Quyên lưu snapshot; phần vận chuyển sử dụng.

| Tên logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| `recipient_name` | Họ tên người nhận | chuỗi ≤ 100 | Có | Không rỗng | `Nguyễn Văn A` |
| `recipient_phone` | Số điện thoại | chuỗi | Có | 10 chữ số, bắt đầu bằng `0` | `0900000000` |
| `province` | Tỉnh/thành | mã/chuỗi | Có | Thuộc danh mục hành chính | `TP. Hồ Chí Minh` |
| `district` | Quận/huyện | mã/chuỗi | Theo danh mục | **[Chờ xác nhận: Yến, Quang]** danh mục địa giới đang dùng có cấp quận/huyện hay không | — |
| `ward` | Phường/xã | mã/chuỗi | Có | Thuộc tỉnh đã chọn | `Phường Bến Nghé` |
| `address_line` | Số nhà, đường | chuỗi ≤ 255 | Có | Không rỗng | `12 Đường A` |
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

### 3.5. Trạng thái vận chuyển đề xuất

Tên chính thức **[Chờ xác nhận: Cường]**.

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
| Trạng thái đơn | Quyên | Yến | Hệ thống/Admin theo quy tắc của Quyên |
| Duyệt thiết kế | Cường (phối hợp Vanh) | Yến | Admin |
| Lần thanh toán | Vũ Huy | Yến | **Chỉ** service VNPay (IPN); Admin chỉ ghi đối soát |
| Thanh toán của đơn | Vũ Huy | Yến | Service thanh toán/COD |
| Vận chuyển | Vũ Huy | Yến | Admin (màn hình do Cường ghép) |
| Thu COD | Vũ Huy | Yến | Vai trò được phân quyền xác nhận thu **[Chờ xác nhận: Quang]** |

**Điều kiện thanh toán để chuyển sản xuất** **[Đã xác nhận]**: đơn VNPay có thanh toán thành công đã được backend xác thực, hoặc đơn COD hợp lệ dù chưa thu tiền. Biểu diễn bằng mã trạng thái đề xuất: (`VNPAY` và `paid`) hoặc (`COD` và `cod_pending`) **[Đề xuất]**. Điều kiện này kết hợp với điều kiện duyệt thiết kế và file in do Cường/Vanh quản lý.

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

| Hạng mục | Tình trạng | Người cung cấp/xác minh | Người cấu hình môi trường | Người tích hợp Backend | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Tài khoản merchant VNPay Sandbox | Chưa xác minh | Vũ Huy kiểm tra và chuẩn bị | Huy xác nhận dùng cho môi trường | Yến | Thông tin đăng nhập không ghi vào tài liệu |
| TMN Code (`VNPAY_TMN_CODE`) | Có biến, chưa có giá trị | Vũ Huy, sau khi có tài khoản | Huy | Yến | |
| Hash Secret (`VNPAY_HASH_SECRET`) | Có biến, chưa có giá trị | Vũ Huy, chuyển qua kênh bảo mật cho Huy | Huy | Yến đọc từ biến môi trường | Không commit, không ghi vào tài liệu, log hoặc tin nhắn nhóm |
| Payment URL (endpoint Sandbox) | Chưa có biến | Vũ Huy đối chiếu tài liệu VNPay | Huy | Yến | Tên biến đề xuất `VNPAY_PAYMENT_URL` **[Chờ xác nhận: Yến]** |
| Return URL (`VNPAY_RETURN_URL`) | Có biến, chưa có giá trị | Huy (URL môi trường) | Huy | Yến | Đường dẫn trang kết quả **[Chờ xác nhận: Yến, Huy]** |
| IPN URL (`VNPAY_IPN_URL`) | Có biến, chưa có giá trị | Huy (URL môi trường) | Huy | Yến | Phải là URL công khai, HTTPS, VNPay gọi tới được; `localhost` không dùng được. Route khung trong `backend/src/routes/payments.routes.js`: `GET /vnpay/ipn`; tiền tố gắn router payments **[Chưa xác minh nguồn]** |
| `APP_BASE_URL` | Có biến, chưa có giá trị; chưa xác minh đã được cung cấp | Huy | Huy | Yến | Cần có trước khi đăng ký Return/IPN URL |
| Thời hạn URL thanh toán | Chưa chốt | Huy quyết định | — | Yến | Giá trị `expires_at`; Vũ Huy đặc tả cách xử lý khi quá hạn |
| Cách tra cứu khi không nhận IPN | Chưa chốt | Vũ Huy đề xuất, Huy duyệt | — | Yến | Đối soát thủ công hoặc API truy vấn của cổng |
| Phiên bản API VNPay | Chưa chốt | Vũ Huy đối chiếu tài liệu chính thức | — | Yến | |
| Kiểm thử giao dịch gắn với đơn hoàn chỉnh | Chưa thực hiện | Vũ Huy, Quyên | Huy | Yến | Cần API tạo đơn và cấu hình môi trường tích hợp tương ứng |

**Vai trò**

- **Vũ Huy – nghiệp vụ thanh toán:** kiểm tra tài khoản merchant Sandbox; kiểm tra TMN Code, Hash Secret và Payment URL theo tài liệu VNPay; bàn giao thông tin bí mật qua kênh bảo mật; kiểm tra nghiệp vụ của các bước tạo thanh toán, Return và IPN; lập ca kiểm thử (P1–P10).
- **Huy – cấu hình môi trường:** cung cấp URL HTTPS và `APP_BASE_URL`; cấu hình TMN Code, Hash Secret trong biến môi trường bảo mật; cấu hình Return URL và IPN URL; gửi thông tin môi trường cho Vũ Huy và Yến; bảo đảm không đưa secret lên GitHub.
- **Yến – tích hợp Backend:** thống nhất tên biến môi trường; kiểm tra route; tích hợp tạo thanh toán, Return và IPN; đọc cấu hình từ biến môi trường; kiểm tra chữ ký, mã đơn và số tiền theo đặc tả.

Ví dụ cấu hình chỉ dùng placeholder:

```env
VNPAY_TMN_CODE=<ma-website-sandbox>
VNPAY_HASH_SECRET=<khong-commit-gia-tri-that>
VNPAY_PAYMENT_URL=<endpoint-sandbox>          # tên biến đề xuất, chờ Yến
VNPAY_RETURN_URL=<APP_BASE_URL>/<duong-dan-trang-ket-qua>
VNPAY_IPN_URL=<APP_BASE_URL>/<tien-to-router-payments>/vnpay/ipn
```

---

## 6. Đầu mối phối hợp

| Đầu mối | Nội dung cần phối hợp |
| --- | --- |
| Huy (leader) | Phê duyệt biểu phí đề xuất (phương án 1, Z1/Z2/Z3) và phân vùng Lâm Đồng; địa chỉ lấy hàng; tiêu chí đơn vượt quy cách; cấu hình môi trường VNPay Sandbox (TMN Code, Hash Secret, Return/IPN URL, `APP_BASE_URL`); thời hạn URL thanh toán; cách xử lý lần thử đang chờ và tra cứu khi thiếu IPN; quy trình xác nhận thu COD và giao thất bại (Q10); chính sách hủy, hoàn, thanh toán đến muộn (Q11) |
| Vũ Huy | Khảo sát giá tham khảo, đề xuất và bàn giao biểu phí; cập nhật bảng phí khi được phê duyệt; kiểm tra tài khoản merchant và thông số VNPay Sandbox; bàn giao secret qua kênh bảo mật; kiểm tra nghiệp vụ tạo thanh toán, Return, IPN và ca kiểm thử |
| Yến | Tên bảng/trường/kiểu dữ liệu của bảng phí và vận chuyển; danh mục mã 34 tỉnh/thành; tên biến Payment URL; đường dẫn Return/IPN; tích hợp Backend VNPay, đọc cấu hình từ biến môi trường |
| Quyên | Dùng phí do backend trả về, tính một lần mỗi đơn; snapshot `shipping_fee`, `shipping_zone`, `rate_version`, `amount_due` và địa chỉ; báo phí lại khi đổi địa chỉ; trạng thái và điều kiện hủy đơn |
| Cường | Tên trạng thái chính thức (thanh toán, vận chuyển, thu COD); màn hình Admin; quyền cập nhật trên Admin |
| Quang | Vai trò được xác nhận thu COD và đối soát; ca kiểm thử từ P1–P10, C1–C8 |
| Kim Anh, Vanh | Quy cách đóng gói, trọng lượng, kích thước thực tế (khi có) để đối chiếu chi phí với hãng vận chuyển và xác định đơn vượt quy cách; không dùng số liệu giả định. File in gắn đúng phiên bản đã duyệt |

## 7. Tài liệu kỹ thuật liên quan

Đường dẫn tương đối tính từ vị trí tệp `docs/giai-doan-1/` trong repository.

- [REQUIREMENTS.md](../../REQUIREMENTS.md) – FR-PAY-01–03, FR-SHP-01–02, FR-ORD-05–06, FR-ADM-06, Q10, Q11.
- [business-workflow.md](../business-workflow.md) – BW-01, ngoại lệ E05, E08, E09, E15.
- Bản đồ tệp theo module: [payments](../architecture/modules/payments.md), [shipping](../architecture/modules/shipping.md), [payment-result](../architecture/modules/payment-result.md), [checkout](../architecture/modules/checkout.md).
