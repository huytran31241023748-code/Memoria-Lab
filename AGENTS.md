# Hướng dẫn dành cho AI Agent — Memoria Lab

Memoria Lab là website thương mại điện tử sản phẩm lưu niệm cá nhân hóa. Thành viên phụ trách kiểm tra và chịu trách nhiệm đối với đầu ra có AI hỗ trợ.

## Đọc theo nhiệm vụ

- [Yêu cầu hiện hành](REQUIREMENTS.md), [luồng nghiệp vụ](docs/business-workflow.md) và [Change Log](CHANGELOG.md) ghi phạm vi, quy tắc và lịch sử thay đổi.
- [README](README.md) là điểm bắt đầu. Xem [bản đồ file](docs/architecture/file-map.md), [API](docs/api/README.md) và [hồ sơ bàn giao](docs/ban-giao/README.md) khi sửa một module.
- [CONTRIBUTING](CONTRIBUTING.md) và [quy ước nhóm](docs/QUY_UOC_DU_AN.md) quy định cách làm việc. [Hướng dẫn AI Development Skills](docs/ai-development-skills/README.md) giải thích cách dùng skill theo công cụ. Chọn skill phù hợp với đầu việc.

## Thực hiện và kiểm chứng

1. Đọc yêu cầu, mã và dữ liệu liên quan. Đối chiếu hợp đồng API và các bên gọi trước khi sửa. Hỏi người phụ trách nếu thiếu căn cứ cho quyết định mới về nghiệp vụ hoặc phạm vi.
2. Giữ thay đổi trong phạm vi được giao. Tái sử dụng quy tắc chung. Thay đổi API hoặc SQL cần nêu phụ thuộc, thứ tự áp dụng và phần cần kiểm thử lại.
3. Chạy kiểm tra phù hợp và ghi rõ môi trường, kết quả, lỗi còn tồn tại. Lưu hồ sơ tại [docs/kiem-thu](docs/kiem-thu/). Chỉ thao tác GitHub, triển khai hoặc chạy SQL trên môi trường chung khi nhiệm vụ hiện tại đã cấp quyền.
4. Ghi thay đổi lớn sau khi chốt phạm vi vào Change Log, kèm tác động. Khai báo phần AI hỗ trợ theo [AI Usage Log](AI_USAGE_LOG.md).

## Dữ liệu và quyền truy cập

- Backend kiểm tra xác thực, vai trò và quyền sở hữu, tính lại giá, voucher, phí giao hàng và đối chiếu kết quả VNPay Sandbox. Giữ phiên bản thiết kế gắn với đơn độc lập với bản nháp và giỏ.
- Kiểm tra loại tệp thực và giới hạn tải lên. Ảnh nguồn, thiết kế và thành phẩm có quyền riêng. QR chỉ mở nội dung được chia sẻ. Camera cần quyền của khách và dừng khi rời luồng sử dụng.
- Bảo vệ secret và dữ liệu cá nhân. Dùng cấu hình môi trường, dữ liệu thử và tài nguyên có quyền sử dụng. Giữ lớp kiểm tra chữ ký, xác thực và phân quyền khi sửa lỗi.
- Thử migration trên SQL Server riêng, kiểm tra đích kết nối trước khi chạy và bàn giao theo [sổ migration](backend/database/migrations/README.md). SQL và kho tệp có cơ chế hoàn tác riêng.

## Công cụ và phạm vi sử dụng

| Công cụ | Cách dùng được ghi nhận | Bản khai báo |
| --- | --- | --- |
| Codex | Hỗ trợ sửa mã theo module, bổ sung kiểm thử, rà soát dữ liệu và tài liệu bàn giao. | [Wishlist và kiểm tra hồi quy](docs/ai-usage/pham-dinh-quang/gd3-wishlist.md) · [Metadata, tệp và QR SP7](docs/ai-usage/vu-ha-phi-yen/gd3-bo-sung-metada-upload-file-email-R2.md) |
| Claude Code | Rà luồng VNPay Sandbox, trang kết quả, vận chuyển và viết ca kiểm thử theo trạng thái. | [Thanh toán và vận chuyển](docs/ai-usage/vu-trong-huy/gd3-thanh-toan-van-chuyen.md) |
| GitHub Copilot (Agent Mode) | Hỗ trợ chuẩn hóa dữ liệu Studio, đối chiếu API lưu thiết kế và viết kiểm thử. | [Studio giai đoạn 2](docs/ai-usage/vuong-thi-anh/gd2-design-persistence.md) |
| ChatGPT và Gemini | ChatGPT hỗ trợ phân tích và nối các thao tác sau mua. Gemini hỗ trợ thiết kế luồng và rà giao diện Photobooth/Studio. | [Chi tiết đơn hàng](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-noi-luong-don-hang.md) · [Luồng Sáng tạo](docs/ai-usage/vuong-thi-anh/gd3-sang-tao-photobooth.md) |

Nhóm chuẩn bị [bộ 15 skill Superpowers](docs/ai-development-skills/README.md) trong repo để dùng cùng công cụ tương thích. Thông tin phiên bản, nguồn và giấy phép nằm trong bộ skill. Đọc trực tiếp bản nguồn trên GitHub hoặc theo hướng dẫn tạo bản nhận diện local khi cần. Phần tạo ảnh được khai báo cùng tệp ảnh và prompt tại [phụ lục hình ảnh AI](docs/ai-generated-images.md).

## Cách giao việc và kiểm tra đầu ra

| Giai đoạn | Thành viên cung cấp hoặc kiểm tra |
| --- | --- |
| Giao việc | Nêu chức năng cần sửa, đầu vào đang có, file hoặc API liên quan, phạm vi được phép và kết quả mong đợi. |
| Rà phương án | Đối chiếu yêu cầu trước khi áp dụng đề xuất, nhất là thay đổi đối với giá, quyền, trạng thái thanh toán, dữ liệu và hợp đồng giữa các module. |
| Kiểm tra kết quả | Đọc diff và kiểm tra luồng chính, trường hợp lỗi, quyền truy cập và phần bị ảnh hưởng. Ghi rõ ca dùng mock, ca chạy SQL local và ca chạy ở môi trường triển khai. |
| Bàn giao | Ghi trong PR hoặc tài liệu bàn giao phần đã sửa, cách kiểm tra, phần còn thiếu và người cần phối hợp. Lưu khai báo theo thành viên trong [AI Usage Log](AI_USAGE_LOG.md). |

## Ví dụ prompt và yêu cầu đã khai báo

Các prompt đại diện dưới đây minh họa cách giao việc cho AI Agent trong dự án. Prompt 1–4 và 6–19 được biên soạn từ bản khai báo của tám thành viên để thể hiện ngữ cảnh, việc cần làm và đầu ra. Prompt 5 là lời nhắc gốc đã lưu. Các kết quả kiểm tra được ghi theo phiên bản và môi trường trong bản khai báo.

### Tra prompt theo thành viên

| Thành viên | Các prompt đại diện |
| --- | --- |
| Trần Lâm Huy | 3. ERD · 10. Giá bản in · 5. Tạo ảnh trang kỷ niệm |
| Nguyễn Hoàng Kim Anh | 6. Chuyển ảnh sang luồng thiết kế · 11. API sản phẩm |
| Vương Thị Anh | 1. Luồng Sáng tạo · 12. Lưu phiên bản Studio |
| Nguyễn Ngọc Thuý Quyên | 2. Thao tác sau mua · 13. Checkout theo dòng giỏ |
| Phạm Đình Quang | 7. Wishlist · 14. Khôi phục mật khẩu · 18. Điều kiện xóa tài khoản |
| Vũ Hà Phi Yến | 8. Quyền tải thành phẩm QR · 15. Dịch vụ email |
| Vũ Trọng Huy | 9. Kết quả VNPay · 16. Phí vận chuyển · 19. Gợi ý Trang chủ |
| Lâm Phú Cường | 4. Tài nguyên Studio · 17. Dashboard |

### Prompt 1. Hoàn thiện luồng Sáng tạo

> Hãy đọc mã hiện có của luồng Sáng tạo. Hoàn thiện bốn bước chọn sản phẩm, chụp ảnh bằng Photobooth, chỉnh thiết kế trong Studio và xem trước khi in cho SP1, SP2, SP3 và SP5. Đồng bộ lối vào Sáng tạo ở menu và chân trang. Kiểm tra bố cục trên điện thoại, máy tính bảng và máy tính. Khi bàn giao, liệt kê tệp đã sửa và ghi rõ ca nào chạy trên trình duyệt, ca nào dùng dữ liệu giả lập và phần nào chưa nối backend.

Căn cứ biên soạn từ [Nhật ký của Vương Thị Anh](docs/ai-usage/vuong-thi-anh/gd3-sang-tao-photobooth.md).

### Prompt 2. Nối ba thao tác sau mua trong chi tiết đơn

> Hãy rà trang chi tiết đơn hàng phía khách và các điểm nối đã có. Nối ba thao tác tiếp tục thanh toán, xem hoặc tải thành phẩm, và mở hoặc quản lý trang kỷ niệm của dòng SP7. Giữ phần yêu cầu hủy đơn ngoài phạm vi đầu việc này vì đã được giao riêng. Bổ sung ca kiểm tra giao diện với dữ liệu giả lập và báo riêng các ca cần VNPay Sandbox, R2 hoặc Azure để xác minh.

Căn cứ biên soạn từ [Nhật ký của Nguyễn Ngọc Thuý Quyên](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-noi-luong-don-hang.md).

### Prompt 3. Đối chiếu ERD với baseline SQL

> Hãy đọc tài liệu kiến trúc của Yến, create-tables.sql, verify-schema.sql và tệp ERD hiện có. Lấy baseline SQL làm căn cứ để đối chiếu bảng, cột, khóa chính, khóa ngoại và ràng buộc duy nhất. Cập nhật sơ đồ draw.io, giữ bản nháp gốc và lập danh sách sai khác cần nhóm xem lại. Giữ nguyên SQL và API. Báo kết quả kiểm tra cấu trúc XML và đối chiếu lược đồ trước khi bàn giao.

Căn cứ biên soạn từ [Nhật ký của Trần Lâm Huy](docs/ai-usage/tran-lam-huy/gd2-database-erd.md).

### Prompt 4. Kiểm thử dữ liệu tài nguyên Studio

> Hãy đối chiếu manifest tài nguyên Studio với migration 012 và cấu hình template. Kiểm tra SP6 v2 có ba vùng ảnh, SP6 v1 còn trong lịch sử và SP8 có đủ hai liên kết thành phần. Bổ sung hoặc cập nhật trình kiểm tra manifest, truy vấn SQL chỉ đọc và ca kiểm thử liên quan. Giữ nguyên engine Studio và dữ liệu dùng chung. Khi báo kết quả, phân biệt kiểm tra tệp với kiểm tra SQL trên cơ sở dữ liệu riêng.

Căn cứ biên soạn từ [Nhật ký của Lâm Phú Cường](docs/ai-usage/lam-phu-cuong/gd3-studio-asset-verify.md).

### Prompt 5. Tạo ảnh trang trí cho trang kỷ niệm

Prompt gốc đã khai báo cho ảnh winter-sprig.webp trong nhật ký của Trần Lâm Huy. [Bản ghi gốc](docs/ai-usage/tran-lam-huy/gd3-trang-tao-ky-niem.md)

> Transparent cutout botanical stationery decoration for the edge of a white love letter on a deep cranberry Christmas website. Create a single delicate evergreen and holly botanical embellishment, minimalist long curving silhouette, a few frosted forest-green slender needles and dusty olive holly leaves, muted red berry cluster and very fine warm gold strands, no bow or typography. Old-fashioned hand-painted winter postcard gouache, authentic botanical detail, elegant airy shape, soft cream highlights. Landscape format, flow gently upward in an arc, transparently cut out and centered, occupy 82% of image with clean margins. No paper, no ground, no backdrop, no other ornaments, no typography or watermark.

### Prompt 6. Rà luồng chuyển ảnh từ chi tiết sản phẩm

> Hãy đối chiếu trang chi tiết sản phẩm với cấu hình tám sản phẩm và các màn chỉnh ảnh hiện có. SP1, SP2, SP3 và SP5 chuyển sang Studio, còn SP4, SP6, SP7 và SP8 vào luồng tải ảnh riêng. Kiểm tra SP4 nhận đúng một ảnh, SP6 đúng ba ảnh và dữ liệu sản phẩm, lựa chọn, số lượng, ảnh được giữ khi chuyển trang. Trả lại danh sách ca đã kiểm tra và điều kiện môi trường còn thiếu.

Biên soạn từ [Nhật ký của Nguyễn Hoàng Kim Anh](docs/ai-usage/nguyen-hoang-kim-anh/gd3-tich-hop-va-kiem-thu.md). Nhật ký ghi 10/10 ca chuyển luồng đạt. Một số ca tích hợp giỏ và SQL chưa xác minh ở mốc đó.

### Prompt 7. Kiểm tra lưu Wishlist sau đăng nhập

> Hãy kiểm tra thao tác thêm sản phẩm yêu thích khi khách chưa đăng nhập và quá trình lưu sau đăng nhập. Chỉ hiển thị thông báo đã lưu khi API xác nhận đúng sản phẩm và trạng thái. Thêm ca phản hồi lỗi để kiểm tra giao diện và giữ nguyên hợp đồng API hiện có. Khi bàn giao, ghi rõ các ca dùng dữ liệu mô phỏng và phần cần kiểm tra lại với SQL thật.

Biên soạn từ [Nhật ký của Phạm Đình Quang](docs/ai-usage/pham-dinh-quang/gd3-wishlist.md). Nhật ký ghi lượt rà bổ sung có 38 ca mô phỏng đạt, gồm Wishlist, Review và Admin.

### Prompt 8. Kiểm tra quyền tải thành phẩm có QR

> Hãy theo dõi luồng tạo và tải PNG thành phẩm từ dòng sản phẩm SP7. Đối chiếu mã QR trong PNG với trang kỷ niệm của đúng dòng đơn. Kiểm tra chủ đơn hoặc quyền Admin, tình trạng thanh toán, tình trạng hủy và trạng thái tệp trước khi cấp tải. Ghi đầu vào, đầu ra và mã lỗi cho bên tích hợp. Báo riêng các kiểm tra dùng dữ liệu giả lập và các ca cần R2 hoặc Azure.

Biên soạn từ [Nhật ký của Vũ Hà Phi Yến](docs/ai-usage/vu-ha-phi-yen/gd3-bo-sung-metada-upload-file-email-R2.md). Bản ghi phân biệt kiểm thử xử lý tệp với lượt rà hợp đồng API để bàn giao.

### Prompt 9. Rà kết quả thanh toán VNPay Sandbox

> Hãy đối chiếu Return URL, IPN và API chi tiết đơn với màn hình kết quả thanh toán. Kiểm tra việc xác nhận đúng mã đơn, số tiền và trạng thái. Trang kết quả chỉ hiện thông tin sau khi API xác nhận quyền truy cập, và phải dọn dữ liệu cũ khi lần đọc mới thất bại. Bổ sung ca kiểm thử cho trường hợp 401, 403 và đơn được thanh toán từ lần thử khác. Ghi tách kiểm thử mô phỏng và giao dịch Sandbox thật.

Biên soạn từ [Nhật ký của Vũ Trọng Huy](docs/ai-usage/vu-trong-huy/gd3-thanh-toan-van-chuyen.md). Kết quả phần này được ghi theo môi trường mock/unit và trình duyệt local dùng API giả.

### Prompt 10. Tính giá theo số bản in

> Hãy đối chiếu công thức giá giữa màn xem trước, giỏ và dòng đơn. SP1, SP2, SP3, SP5 và SP7 tính giá bản đầu rồi cộng 30.000 đồng cho mỗi bản thêm. SP4, SP6 và SP8 tính theo đơn giá nhân số bản. Kiểm tra cả tám sản phẩm ở số lượng một và hai. Khi đổi tùy chọn, ghi vào đúng dòng giỏ. Nếu dòng cũ đã mất, chỉ tạo dòng mới sau khi khách xác nhận. Ghi riêng kết quả mô phỏng và kết quả thử migration.

Biên soạn từ [Nhật ký của Trần Lâm Huy](docs/ai-usage/tran-lam-huy/gd3-gio-hang-gia-ban-in.md). Nhật ký ghi đã kiểm tra giá một và hai bản cho tám sản phẩm, cùng ca khôi phục dòng SP1 trên trình duyệt với dữ liệu mô phỏng.

### Prompt 11. Rà API danh mục và chi tiết sản phẩm

> Hãy đọc cấu trúc dữ liệu của tám sản phẩm và danh sách lựa chọn đã chốt. Đối chiếu các trường dùng trong API danh mục và API chi tiết với phần hiển thị ở cửa hàng. Kiểm tra cách tra giá và phụ phí theo sản phẩm và lựa chọn. Bổ sung ca cho sản phẩm hoặc mã lựa chọn không tồn tại. Khi bàn giao, ghi rõ dữ liệu nào lấy từ API, trường nào cần thống nhất thêm và các ca đã kiểm tra.

Biên soạn từ [Nhật ký của Nguyễn Hoàng Kim Anh](docs/ai-usage/nguyen-hoang-kim-anh/gd2-api-va-giao-dien-san-pham.md). Bản khai báo ghi AI hỗ trợ cấu trúc API, kết nối dữ liệu giao diện và rà soát trường hợp mã sản phẩm hoặc lựa chọn không hợp lệ.

### Prompt 12. Lưu và mở lại phiên bản thiết kế Studio

> Hãy rà luồng lưu và mở thiết kế qua API /api/designs. Đối chiếu dữ liệu với designs, design_versions, combo_groups và template_id. Giữ các trường ảnh nguồn, vị trí cắt, chữ, sticker, nền và vùng khóa đúng cấu trúc canvas_config_json. Kiểm tra quyền theo chủ thiết kế và từng phiên bản. Ghi rõ thao tác nào cần module quản lý tệp, bổ sung ca lưu/đọc lại và cập nhật hợp đồng API theo đầu ra đã kiểm tra.

Biên soạn từ [Nhật ký của Vương Thị Anh](docs/ai-usage/vuong-thi-anh/gd2-design-persistence.md). Nhật ký ghi 7/7 ca kiểm thử nhóm lưu thiết kế đạt tại thời điểm bàn giao.

### Prompt 13. Checkout theo các dòng giỏ được chọn

> Hãy cập nhật giỏ theo quy tắc cho phép thêm sản phẩm khi chưa có ảnh. Giữ giỏ trình duyệt khi khách đăng nhập. Ở checkout, nhận các mã dòng giỏ khách đã chọn, kiểm tra quyền và độ hoàn thiện từng dòng, rồi giữ lại các dòng chưa đặt. Cấp mã liên kết QR khi tạo dòng đơn SP7 và khóa phiên bản thiết kế sau khi thanh toán thành công. Rà các ràng buộc SQL liên quan và bổ sung ca cho giỏ thiếu ảnh, dòng chưa chọn và lỗi tạo đơn.

Biên soạn từ [Nhật ký của Nguyễn Ngọc Thuý Quyên](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-gio-don-theo-quy-tac-moi.md). Nhật ký ghi các thay đổi ở migration 009, hợp đồng checkout, xử lý trạng thái sau thanh toán và điểm nối QR.

### Prompt 14. Rà luồng đổi và khôi phục mật khẩu

> Hãy rà thao tác đổi mật khẩu khi đã đăng nhập và luồng đặt lại mật khẩu qua email. Đối chiếu quyền của tài khoản, thời hạn và khả năng dùng một lần của token. Kiểm tra thu hồi các phiên theo quy tắc sau khi đổi mật khẩu. Bổ sung ca token hết hạn, token đã dùng, xác nhận đồng thời và lỗi gửi email. Tách kết quả kiểm thử SQL riêng, email giả lập và thao tác nhận thư thật.

Biên soạn từ [Nhật ký của Phạm Đình Quang](docs/ai-usage/pham-dinh-quang/gd2-account-management.md). Bản ghi ghi nhận kiểm thử token, thu hồi phiên và xử lý gửi lại, đồng thời mô tả lần người dùng tự thử email khôi phục trên môi trường local.

### Prompt 15. Bàn giao dịch vụ email Brevo dùng chung

> Hãy rà cấu hình Brevo, dịch vụ gửi email dùng chung và script gửi thư thử. Xác định trường bắt buộc trong biến môi trường và cách module tài khoản gọi dịch vụ. Chuẩn bị hướng dẫn cấu hình và ca kiểm tra cho người tiếp nhận. Giữ API key trong cấu hình riêng. Ghi riêng trường hợp kiểm tra cấu hình, kiểm tra bằng dữ liệu giả lập và trường hợp đã xác nhận thư đến hộp thư thử.

Biên soạn từ [Nhật ký của Vũ Hà Phi Yến](docs/ai-usage/vu-ha-phi-yen/gd2-shared-email-service.md). Nhật ký ghi commit bàn giao lớp email và cấu hình. Bản ghi yêu cầu xác minh với cấu hình hợp lệ trước khi kết luận đã gửi email tới người nhận.

### Prompt 16. Tính phí vận chuyển và kiểm tra ngưỡng miễn phí

> Hãy rà luồng báo phí theo vùng và luồng chốt phí khi tạo đơn. Tính phí một lần cho mỗi đơn. Xét ngưỡng miễn phí 300.000 đồng trên tiền hàng sau voucher. Báo phí tham khảo phải thể hiện nếu đang dùng biểu phí nháp. Khi tạo đơn, dùng biểu phí đã phê duyệt còn hiệu lực. Kiểm tra ba vùng, ngưỡng sát mốc miễn phí, biểu phí hết hiệu lực và tình huống chưa có biểu phí được duyệt.

Biên soạn từ [Nhật ký của Vũ Trọng Huy](docs/ai-usage/vu-trong-huy/gd2-shipping-fee-cod-vnpay.md). Nhật ký ghi 46/46 ca vận chuyển dùng mock đạt tại mốc bàn giao. Lượt đó chưa thử SQL Server thật hoặc Render.

### Prompt 17. Đối chiếu các chỉ số Dashboard Admin

> Hãy đối chiếu các chỉ số Dashboard Admin với dữ liệu SQL của đơn hàng, lần thanh toán, khách hàng và giao hàng. Dùng truy vấn chỉ đọc cho phép lọc khoảng thời gian. Kiểm tra đơn thanh toán thành công, callback lặp, đơn hủy, khoảng ngày rỗng và SP8 được tính theo đơn vị combo. Bổ sung ca quyền Admin và ghi số liệu đối chiếu từ database thử riêng.

Biên soạn từ [Nhật ký của Lâm Phú Cường](docs/ai-usage/lam-phu-cuong/gd3-admin-dashboard.md). Nhật ký ghi việc chạy fixture trên SQL Server local và đối chiếu kết quả API, giao diện và truy vấn SQL.

### Prompt 18. Kiểm tra điều kiện xóa tài khoản

> Đối chiếu luồng gửi và nhập OTP xóa tài khoản với trạng thái đơn, giao dịch hoàn tiền và chia sẻ QR. Kiểm tra khách vẫn theo dõi được đơn đang mở, có đường dẫn tắt chia sẻ và có thể nhập lại mã còn hiệu lực khi mở hộp thoại. Ghi rõ ca kiểm thử local, kết quả migration Azure và những ca cần tài khoản thử trực tuyến.

Biên soạn từ [nhật ký xác thực của Phạm Đình Quang](docs/ai-usage/pham-dinh-quang/account-otp-social.md) và [hồ sơ rà PR #113](docs/kiem-thu/account-otp-social.md#điều-kiện-xóa-tài-khoản-trong-pr-113).

### Prompt 19. Tích hợp gợi ý theo hành vi ở Trang chủ

> Dùng lại dữ liệu tìm kiếm, lượt xem, giỏ, yêu thích và đơn đã thanh toán để xếp hạng sản phẩm đang bán. Tách dữ liệu khách vãng lai với dữ liệu Customer theo phiên và nêu lý do đề xuất. Kiểm tra API, trạng thái dự phòng và hiển thị theo từng loại người dùng. Ghi phạm vi thử trên local và kết quả xác minh migration.

Biên soạn từ [nhật ký gợi ý của Vũ Trọng Huy](docs/ai-usage/vu-trong-huy/gd6-de-xuat-ca-nhan-hoa-backend.md).
