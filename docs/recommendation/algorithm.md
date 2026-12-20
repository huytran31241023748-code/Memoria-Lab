# Đề xuất sản phẩm — Thuật toán Hybrid theo quy tắc

Bộ tài liệu: [README](README.md). Mã nguồn: [recommendation-score.service.js](../../backend/src/services/recommendations/recommendation-score.service.js), [profile.service.js](../../backend/src/services/recommendations/profile.service.js), [text.js](../../backend/src/services/recommendations/text.js).

> Đây là **thuật toán chấm điểm theo quy tắc**, không phải machine learning hay AI. Giao diện không ghi nhãn "AI".

## 1. Hồ sơ sở thích (tạo khi gọi API, không lưu bảng)

`profile.service.buildProfile` gộp các nguồn sau:

- **Tìm kiếm:** từ khóa trong `recommendation_events` (tối đa 20 từ gần nhất, 180 ngày).
- **Xem:** sự kiện `view` cộng `product_views` của tài khoản.
- **Giỏ:** sự kiện `cart_add` cộng `cart_items`.
- **Yêu thích:** sự kiện `wishlist_add` cộng `wishlist_items`.
- **Mua:** `orders/order_items` đã thanh toán, chưa hủy, trong 365 ngày.

Cùng một sản phẩm thì lấy số lần và thời điểm lớn nhất, để không đếm đôi.

**Phạm vi dữ liệu:**

| Trường hợp | Dữ liệu được đọc |
| --- | --- |
| Customer đăng nhập | Dữ liệu của tài khoản, cộng sự kiện ẩn danh (`user_id IS NULL`) của cookie hiện tại. |
| Khách vãng lai, Admin | Chỉ sự kiện ẩn danh của cookie. |

Không bao giờ đọc lịch sử của tài khoản khác. Người dùng sau trên máy dùng chung cũng không thấy hành vi lúc người trước còn đăng nhập.

## 2. Đặc trưng sản phẩm

Đặc trưng là vector thưa có trọng số, lấy từ DB thật:

| Nhóm | Ví dụ | Trọng số |
| --- | --- | --- |
| Danh mục | `cat:frames` | 1 |
| QR | `qr:1` | 1 |
| Layout (họ) | `layout:strip` | 0.6 |
| Số ảnh | `photos:1` / `photos:2-3` / `photos:4+` | 0.5 |
| Giá | `price:low` (<100k) / `mid` (100–160k) / `high` (>160k) | 0.4 |
| Phong cách, chất liệu, kích thước | `attr:materials:go mdf` | 0.4 |

Độ tương đồng giữa hai sản phẩm là cosine của hai vector.

## 3. Năm thành phần điểm (mỗi thành phần trong [0, 1])

```
Điểm = 0.30·Search + 0.25·View + 0.25·Purchase + 0.10·Similarity + 0.10·Relation + 0.05·Popularity
Sản phẩm khách đã mua: nhân 0.35 (hạ điểm, không loại hẳn để vẫn có thể mua lại)
```

Bán rã: `0.5^(số ngày / chu kỳ)`. Chu kỳ: tìm kiếm 14 ngày, xem 14, giỏ 21, yêu thích 30, mua 90.

### A. Search relevance (30%)

- **Khớp từ khóa thật** với tên, mô tả, danh mục, specs, phong cách/chất liệu/kích thước. So sánh không dấu, bỏ từ nối, và cần khớp ít nhất 50% số từ. Thêm 0.25 nếu cả cụm nằm trong tên.
- **Ý định quà tặng** (`SEARCH_INTENTS`): cụm khách gõ được mở rộng thành từ ngữ hoặc đặc trưng rồi so với **dữ liệu thật** của sản phẩm. Không ánh xạ tới mã sản phẩm nào.
  - "sinh nhật" → lời chúc, chúc mừng, thiệp, quà tặng, trao tặng, lời nhắn.
  - "mã QR" → đặc trưng `qr:1`.
  - "để bàn" → để bàn, trưng bày.
  - "quà đôi" → người thương, kỷ niệm, khoảnh khắc.
  - "ảnh kỷ niệm", "lời cảm ơn" và "quà bạn bè" cũng có quy tắc tương tự.
- Điểm của mỗi lần tìm bằng max(khớp từ khóa, khớp ý định) nhân bán rã; cộng các lần tìm rồi giới hạn ở 1.

### B. View behavior (25%)

- **Mức quan tâm** = Σ (xem ×1, giỏ ×1.5, yêu thích ×1.5) × bán rã × (1 + log2(số lần)), rồi bão hòa về [0, 1) bằng `1 − e^(−x)`.
- Sản phẩm chưa xem nhận **0.7 × tương đồng × mức quan tâm** của sản phẩm đã xem giống nhất.

### C. Purchase behavior (25%)

Với mỗi sản phẩm đã mua *q* (trọng số theo bán rã 90 ngày và số lượng):

- Sản phẩm **khác danh mục** (bổ trợ): `0.45 + 0.55·sim(p, q)`.
- Sản phẩm **cùng danh mục**: `0.6·sim(p, q)`.

Nhờ đó khách đã mua dải ảnh được ưu tiên gợi ý khung hoặc combo hợp đặc trưng, thay vì một dải ảnh khác.

### D. Product similarity (10%)

Cosine giữa sản phẩm và "vector hồ sơ" (tổng đặc trưng của các sản phẩm khách đã quan tâm, mua, hoặc khớp tìm kiếm), không tính đóng góp của chính sản phẩm đó.

### E. Product relationship (10%)

- Lấy `product_relations` (nếu có dòng); độ mạnh `1 − 0.1·sort_no`, tối thiểu 0.5.
- Lấy "mua cùng": cặp sản phẩm cùng được **ít nhất 3 khách độc lập** mua (đơn đã thanh toán, 365 ngày). API chỉ đọc số đếm cặp, không đọc người mua.
- Hạt giống: đã mua ×1, giỏ ×0.8, yêu thích ×0.7, đã xem ×0.5.
- Không có dữ liệu quan hệ thì thành phần này bằng 0, hệ thống vẫn chạy bình thường.

### Popularity (5%, phá hòa và dự phòng)

Số lượng bán 90 ngày (đơn đã thanh toán) ×3, cộng lượt xem 30 ngày ×0.2, chuẩn hóa theo max.

## 4. Lọc, xếp hạng, dự phòng

1. Chỉ chấm điểm sản phẩm **đủ điều kiện**: `is_active = 1`, `admin_removed_at IS NULL`, danh mục `is_active = 1`, đồng thời có trong danh mục công khai của `catalog.service` (giá khuyến mãi đồng bộ với trang Sản phẩm).
2. Sản phẩm có điểm cá nhân > 0.03 được xếp theo điểm, tối đa 2 sản phẩm mỗi danh mục ở lượt chọn đầu; còn thiếu chỗ mới nới điều kiện này.
3. Bù cho đủ `limit` bằng sản phẩm phổ biến; sản phẩm đã mua xếp cuối. Không trùng sản phẩm. Không tự thêm vào giỏ.
4. Trạng thái trả về:
   - `new`: không có điểm cá nhân → "Khám phá những món quà dành cho bạn".
   - `purchase`: có lý do dựa trên đơn đã mua → "Gợi ý tiếp theo dành cho bạn".
   - `interest`: các trường hợp còn lại → "Dựa trên những gì bạn quan tâm".

## 5. Lý do đề xuất

Lý do lấy từ thành phần có đóng góp lớn nhất, luôn ứng với tín hiệu thật:

| Mã | Ví dụ nhãn |
| --- | --- |
| `search` / `search_intent` | Vì bạn đã tìm “khung gỗ” · Hợp với nhu cầu “quà sinh nhật” bạn đã tìm · Vì bạn quan tâm đến các sản phẩm có mã QR |
| `recently_viewed` / `added_to_cart` / `wishlisted` | Bạn đã xem gần đây · Bạn đã thêm vào giỏ hàng · Bạn đã lưu vào yêu thích |
| `similar_viewed` | Tương tự Postcard 2×2 – Y2K bạn đã quan tâm |
| `complements_purchase` / `same_line_purchase` / `buy_again` | Có thể kết hợp với Photostrip 1×3 – Hàn Quốc bạn đã mua · Bạn đã mua – có thể đặt thêm |
| `bought_together` / `related` | Thường được mua cùng … · Đi kèm phù hợp với … |
| `similar_qr` / `category` / `similar_style` | Phù hợp với dòng Dải ảnh bạn đã chọn |
| `popular` / `discover` | Được nhiều khách chọn mua gần đây · Gợi ý để bạn khám phá |

## 6. Hiệu chỉnh trên dữ liệu thử

Trọng số đề xuất ban đầu (30/25/25/10/10) được giữ. Những chỗ đã chỉnh sau khi kiểm thử:

- **Ngưỡng khớp 50%:** "thiệp lời chúc" từng gắn nhầm lý do tìm kiếm cho SP2 chỉ vì trùng chữ "lời".
- **Ưu tiên ý định khi bằng điểm:** "mã QR" khớp cả từ khóa lẫn đặc trưng `qr:1`, nên nhãn ưu tiên "Vì bạn quan tâm đến các sản phẩm có mã QR".
- **Thêm phong cách/chất liệu/kích thước vào nội dung tìm kiếm:** "khung gỗ" trước đó không khớp "Gỗ MDF".
- **Mua cùng cần 3 khách độc lập:** fixture có đúng 3 khách mua cặp SP1+SP4. Các cặp chỉ có 1 khách bị loại.

Với 8 sản phẩm và dữ liệu thử nhỏ, đây vẫn là trọng số khởi đầu. Khi có dữ liệu thật nên đo lại, ví dụ tỷ lệ khách bấm vào gợi ý (chưa ghi sự kiện này vì đặc tả chỉ có 4 loại).
