# Đề xuất sản phẩm cá nhân hóa — Nghiên cứu và thiết kế

Người thực hiện: Vũ Trọng Huy (Vũ Huy). Ngày: 18/12/2026. Bộ tài liệu: [README](README.md).

Bản này ghi lại những gì đã đọc được thực tế. Nguồn nào không truy cập được thì ghi rõ, và không lấy số liệu từ nguồn đó.

## 1. Các mô hình đã tìm hiểu

| Mô hình | Ý chính | Nguồn đã đọc |
| --- | --- | --- |
| **Content-based filtering** | Mô tả mỗi sản phẩm bằng vector đặc trưng, mô tả người dùng trong cùng không gian, rồi xếp hạng bằng dot product/cosine. Chỉ dùng dữ liệu của chính người đó. | Google for Developers – Content-based filtering basics |
| **Candidate generation → scoring** | Sinh tập ứng viên nhỏ rồi mới xếp hạng. Cosine tránh việc sản phẩm phổ biến lấn át như dot product. | Google for Developers – Candidate generation overview |
| **Item-to-item collaborative filtering** | Gợi ý theo "khách mua A cũng mua B", tính quan hệ giữa sản phẩm thay vì giữa người dùng. | Amazon Science: trang trả HTTP 202 rỗng, **không đọc được**. Ý tưởng chỉ dùng ở mức khái niệm phổ biến, không trích dẫn. |
| **Loại gợi ý thương mại điện tử** | Dành cho bạn, đã xem gần đây, thường mua cùng, bán chạy/thịnh hành làm dự phòng. Thu thập sự kiện xem, thêm giỏ, mua. | Adobe Commerce Product Recommendations (2 trang đọc được ở lượt nghiên cứu đầu; 1 URL khác trả 404) |
| **Dữ liệu tương tác** | Bảng log tối thiểu gồm USER_ID, ITEM_ID, EVENT_TYPE, TIMESTAMP. Mô hình học máy cần khoảng 1.000+ tương tác, 25+ người dùng. | Amazon Personalize – interactions dataset |

Shopee, Tiki, Appier, Insider: công cụ đọc web bị chặn hoặc lỗi (Shopee engineering DNS lỗi, Tiki 504, Brands Vietnam 403, Appier bị chặn). Từ quan sát chung, các sàn này gợi ý theo lịch sử tìm kiếm, sản phẩm đã xem và ngữ cảnh mua sắm. Tài liệu này không trích số liệu hay cơ chế nội bộ của họ.

## 2. Cách họ thu thập và xử lý hành vi

- Ghi sự kiện dạng **(ai, sản phẩm, loại hành vi, thời điểm)**. Memoria Lab dùng đúng mô hình này cho `dbo.recommendation_events`.
- Phân biệt người dùng đăng nhập với khách ẩn danh bằng mã phiên hoặc cookie. Danh tính do server cấp, không nhận từ client.
- Hành vi gần đây được tính nặng hơn. Ở đây dùng bán rã theo thời gian.
- Sản phẩm khách đã mua thường bị hạ điểm hoặc thay bằng sản phẩm bổ trợ.
- Luôn có **dự phòng** (bán chạy/thịnh hành) cho khách mới.

## 3. Phù hợp và không phù hợp với Memoria Lab

| Phù hợp | Không phù hợp ở quy mô hiện tại |
| --- | --- |
| Chấm điểm theo đặc trưng thật của 8 sản phẩm: danh mục, layout, số ảnh, QR, giá, phong cách/chất liệu/kích thước. | Mô hình học máy (embedding, matrix factorization, Amazon Personalize): dữ liệu thấp hơn rất nhiều ngưỡng tối thiểu. |
| "Mua cùng" với ngưỡng tối thiểu 3 khách độc lập. | Bảng điểm tính sẵn hay job huấn luyện: 8 sản phẩm thì tính trực tiếp khi gọi API vẫn nhanh. |
| Lý do đề xuất bằng tiếng Việt, xuất phát từ tín hiệu thật. | Dịch vụ bên thứ ba: tốn phí, gửi dữ liệu khách ra ngoài. |
| Dự phòng bán chạy từ đơn đã thanh toán. | Nhãn "AI Recommendation": hệ thống là quy tắc chấm điểm, không phải AI. |

## 4. Kiến trúc được chọn

**Hybrid recommendation theo quy tắc**, tính khi gọi API, không lưu profile:

```
Trình duyệt ── recommendation-tracking.js ──POST /api/recommendations/events──► event.service ──► dbo.recommendation_events
          └─ recommendation-ui.js ── recommendation-api.js ──GET /api/recommendations──►
               recommendation.service ─► model (events, orders đã thanh toán, product_views/cart_items/wishlist_items,
                                                 products + product_components + product_categories, product_relations)
                                       ─► profile.service (hồ sơ tạm thời)
                                       ─► recommendation-score.service (5 thành phần điểm + lý do)
```

Chi tiết: [database-design.md](database-design.md), [algorithm.md](algorithm.md), [api-documentation.md](api-documentation.md).

## 5. Tài liệu kỹ thuật tham khảo

- Google for Developers – Candidate generation: https://developers.google.com/machine-learning/recommendation/overview/candidate-generation
- Google for Developers – Content-based filtering: https://developers.google.com/machine-learning/recommendation/content-based/basics
- Amazon Personalize – Interactions dataset: https://docs.aws.amazon.com/personalize/latest/dg/interactions-datasets.html
- Adobe Commerce – Recommendation types: https://experienceleague.adobe.com/en/docs/commerce/product-recommendations/admin/type
- Adobe Commerce – Events: https://experienceleague.adobe.com/en/docs/commerce/product-recommendations/developer/events
- Microsoft Learn – Index design guide (filtered index, INCLUDE): https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-index-design-guide
- OWASP – Session Management Cheat Sheet (entropy, HttpOnly, SameSite, `__Host-`): https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP API Security 2023 – API4 Unrestricted Resource Consumption (giới hạn limit, rate limit, timeout): https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/
- MDN – Using the Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
- MDN – AbortSignal.timeout(): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
- MDN – Set-Cookie: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie

Không đọc được trong phiên (chỉ ghi để người sau tự kiểm tra): Amazon Science item-to-item (HTTP 202 rỗng), OWASP Input Validation và W3C WAI-ARIA APG landmark (công cụ chặn), Adobe `admin/create/type` (404). Phần kiểm tra đầu vào và landmark được làm theo hiểu biết chung về các chuẩn này, chưa đối chiếu nguyên văn.
