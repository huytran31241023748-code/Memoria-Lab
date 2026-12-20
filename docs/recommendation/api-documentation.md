# Đề xuất sản phẩm — API

Bộ tài liệu: [README](README.md). Route: [recommendations.routes.js](../../backend/src/routes/recommendations.routes.js).

Phản hồi theo quy ước chung `{ success, data }` / `{ success:false, error:{ code, message } }`. Lỗi 5xx không lộ chi tiết.

## Nhận diện khách

- **Customer đăng nhập:** `optionalAuth` dùng lại `requireAuth` hiện có. Có cookie phiên hợp lệ thì có `req.user`. Phiên hết hạn hoặc giả thì xử lý như khách vãng lai: không xóa phiên, không đổi giỏ. Chỉ `role = 'customer'` được cá nhân hóa theo tài khoản; Admin được xử lý như khách vãng lai.
- **Khách vãng lai:** cookie do server cấp:

| Môi trường | Tên cookie | Thuộc tính |
| --- | --- | --- |
| HTTP local | `memoria_visitor_dev` | `HttpOnly; SameSite=Lax; Path=/; Max-Age=7776000` (90 ngày) |
| HTTPS | `__Host-memoria_visitor` | Như trên, thêm `Secure`, không có `Domain` |

  Giá trị cookie là `crypto.randomBytes(32)` dạng base64url (43 ký tự). DB chỉ lưu SHA-256 (32 byte).
- **Không bao giờ** nhận `user_id`, `visitor_hash` hay mã khách từ body, query hoặc header. Hai cookie cùng tên hoặc sai định dạng thì cấp mã mới.

Mọi phản hồi có `Cache-Control: private, no-store` và `Vary: Cookie`.

## `GET /api/recommendations?limit=4`

`limit` từ 1 đến 12, mặc định 4. Sai thì trả 400. Truy vấn DB có hạn 4 giây; quá hạn hoặc lỗi DB trả 503 `RECOMMENDATION_UNAVAILABLE`.

```json
{
  "success": true,
  "data": {
    "strategy": "personalized",
    "personalized": true,
    "state": "interest",
    "title": "Dựa trên những gì bạn quan tâm",
    "description": "Những sản phẩm được lựa chọn dựa trên điều bạn quan tâm.",
    "basedOn": { "searches": 1, "views": 1, "carts": 0, "wishlists": 0, "purchases": 0 },
    "items": [
      {
        "productId": 7,
        "name": "Dải ảnh + QR Digital Keepsake",
        "price": 119000,
        "image": "…",
        "detailUrl": "product-detail.html?id=7",
        "reason": "Vì bạn quan tâm đến các sản phẩm có mã QR",
        "reasonCode": "search_intent",
        "product": { "…": "đối tượng sản phẩm của catalog.service, dùng cho createProductCard" }
      }
    ]
  }
}
```

- `state`: `new` | `interest` | `purchase` (ba trạng thái giao diện).
- `strategy`: `personalized` | `popular`.
- `basedOn` chỉ đếm số mục trong hồ sơ của chính khách. API không trả điểm số và không trả thông tin người mua khác.

## `POST /api/recommendations/events`

Origin phải bằng `APP_BASE_URL` (dùng lại `requirePublicAuthOrigin`), nếu không thì trả 403. Giới hạn 40 sự kiện/60 giây cho mỗi người; vượt thì trả 429 kèm `Retry-After`.

```json
{ "eventType": "search", "searchTerm": "quà sinh nhật" }
{ "eventType": "view", "productId": 4 }
{ "eventType": "cart_add", "productId": 4 }
{ "eventType": "wishlist_add", "productId": 4 }
```

**Kiểm tra đầu vào:**

- `eventType` chỉ nhận 4 giá trị trên.
- `searchTerm`: bỏ ký tự điều khiển, gộp khoảng trắng, cắt còn 100 ký tự; phải có ít nhất 2 ký tự sau khi chuẩn hóa.
- `productId`: số nguyên dương, tối đa 2147483647.

**Phản hồi:** `202 { "success": true, "data": { "recorded": true|false } }`. `false` khi:

- sự kiện trùng trong cửa sổ thời gian (xem 30 phút, tìm 10 phút, giỏ 2 phút, yêu thích 10 phút); hoặc
- sản phẩm không tồn tại hoặc không còn bán.

Câu lệnh SQL đều tham số hóa.

**Phía trình duyệt:** `recommendation-tracking.js` gửi kiểu "bắn rồi quên" (`keepalive`, bỏ qua lỗi), nên tracking hỏng không ảnh hưởng trang. Không gửi gì khi trình duyệt bật Global Privacy Control hoặc Do Not Track.

## Mã lỗi

| HTTP | `code` | Khi nào |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `limit` hoặc thân sự kiện sai. |
| 400 | `VISITOR_REQUIRED` | Không xác định được người gửi. |
| 403 | (của `requirePublicAuthOrigin`) | Origin lạ hoặc thiếu Origin. |
| 429 | `RECOMMENDATION_RATE_LIMITED` | Gửi quá nhanh. |
| 503 | `RECOMMENDATION_UNAVAILABLE` | DB lỗi, quá thời gian, hoặc 031 chưa áp dụng. |

## Frontend

| Tệp | Vai trò |
| --- | --- |
| `js/recommendation/recommendation-api.js` | `fetchRecommendations({limit, timeoutMs=6000})` dùng `AbortSignal.timeout`. |
| `js/recommendation/recommendation-ui.js` | Khối `#home-recommendation`: khung giữ chỗ khi tải, ba trạng thái, thông báo rỗng. Khi API lỗi thì dùng danh mục đang có trên trang với nhãn "Gợi ý để bạn khám phá", không dùng lý do cá nhân; không có danh mục thì ẩn khối. |
| `js/recommendation/recommendation-tracking.js` | Ghi các sự kiện: `search` (submit `#product-search-form` và `?q=`), `view` (`product-detail.html?id=`), `cart_add` (so số lượng trước/sau sự kiện `cartUpdated`), `wishlist_add` (click capture trên `[data-wishlist-button]` rồi xác nhận `aria-pressed="true"` sau `memoria:wishlist-change`). Chỉ lắng nghe, không sửa module Giỏ hay Yêu thích. |
| `css/home-recommendation.css` | Chỉ dùng token chung của `style.css`. |
