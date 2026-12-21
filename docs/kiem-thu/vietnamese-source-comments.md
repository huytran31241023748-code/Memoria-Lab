# Bổ sung chú giải mã nguồn Memoria Lab

Đối chiếu với bản main `d378493`. Phạm vi gồm mã giao diện, API, SQL, tập lệnh và kiểm thử do nhóm duy trì.

| Kết quả | Số tệp |
| --- | --- |
| Bổ sung chú giải cho tệp chưa có chú giải | 51 |
| Bổ sung chú giải ở luồng phức tạp trong tệp đã có chú giải | 37 |
| Việt hóa chú giải và đề mục tiếng Anh | 33 |
| Bổ sung dấu cho chú giải tiếng Việt | 4 |

Có 120 tệp mã nguồn thay đổi. Năm tệp thuộc cả nhóm cần giải thích thêm và nhóm cần Việt hóa, nên được ghi nhận ở cả hai bảng chi tiết.

## Tệp chưa có chú giải

| Tệp | Nội dung bổ sung |
| --- | --- |
| [`admin.html`](../../admin.html) | Từng panel được module quản trị gắn vào qua data-admin-panel. Giữ các hook để module điều hướng biết lúc nào cần đọc dữ liệu. |
| [`backend/database/migrations/013-contact-messages.sql`](../../backend/database/migrations/013-contact-messages.sql) | Tạo hộp thư Liên hệ một lần trên cơ sở dữ liệu ứng dụng. Có thể chạy lại khi bảng đã tồn tại. |
| [`backend/src/config/env.js`](../../backend/src/config/env.js) | Chỉ dùng giá trị mặc định khi biến chưa được điền; giá trị sai định dạng hoặc vượt cận phải báo lỗi cấu hình. |
| [`backend/src/controllers/contact.controller.js`](../../backend/src/controllers/contact.controller.js) | Trả mã yêu cầu do tầng nghiệp vụ cấp để trang Liên hệ hiển thị biên nhận. |
| [`backend/src/controllers/health.controller.js`](../../backend/src/controllers/health.controller.js) | Health xác nhận tiến trình HTTP đang chạy; readiness kiểm tra thêm khả năng nối cơ sở dữ liệu. |
| [`backend/src/controllers/memories/content.controller.js`](../../backend/src/controllers/memories/content.controller.js) | Các thao tác này dùng phiên của khách và do dịch vụ kiểm tra quyền đối với dòng đơn hoặc trang kỷ niệm. |
| [`backend/src/controllers/memories/qr-code.controller.js`](../../backend/src/controllers/memories/qr-code.controller.js) | Xuất ảnh QR cho chủ đơn dưới dạng SVG, lấy đích chia sẻ từ trang kỷ niệm đã gắn với dòng đơn. |
| [`backend/src/controllers/memories/sharing.controller.js`](../../backend/src/controllers/memories/sharing.controller.js) | Nhánh công khai và nhánh chủ đơn dùng cùng cách truyền ảnh; dịch vụ được truyền vào quyết định quyền đọc. |
| [`backend/src/controllers/vouchers/available.controller.js`](../../backend/src/controllers/vouchers/available.controller.js) | Trả danh sách voucher khả dụng theo dữ liệu mà dịch vụ voucher tính cho yêu cầu hiện tại. |
| [`backend/src/models/contact.model.js`](../../backend/src/models/contact.model.js) | Mã gửi đồng thời là khóa chống lưu trùng. Chỉ trả biên nhận cũ nếu từng trường nội dung còn khớp. |
| [`backend/src/models/health.model.js`](../../backend/src/models/health.model.js) | Truy vấn nhẹ để xác nhận kết nối SQL phản hồi, không dùng kết quả này để kết luận schema đã đầy đủ. |
| [`backend/src/models/memories/memory.model.js`](../../backend/src/models/memories/memory.model.js) | Gắn trang kỷ niệm với chủ sở hữu, thiết kế và phiên bản đã được chuyển từ luồng đơn hàng. |
| [`backend/src/models/memories/share.model.js`](../../backend/src/models/memories/share.model.js) | Trang công khai phải đang chia sẻ, còn hiệu lực và thuộc đúng một dòng SP7 đã thanh toán, chưa hủy. |
| [`backend/src/routes/contact.routes.js`](../../backend/src/routes/contact.routes.js) | Biểu mẫu công khai vẫn phải gửi từ nguồn hợp lệ. Phản hồi chứa mã yêu cầu nên được trả với no-store. |
| [`backend/src/routes/health.routes.js`](../../backend/src/routes/health.routes.js) | Tách kiểm tra tiến trình chạy khỏi kiểm tra kết nối để tình trạng SQL không bị hiểu là tiến trình đã dừng. |
| [`backend/src/routes/index.js`](../../backend/src/routes/index.js) | Ghép đường dẫn của từng module dưới tiền tố API do ứng dụng đặt; module con giữ phần kiểm tra quyền tương ứng. |
| [`backend/src/routes/memories.routes.js`](../../backend/src/routes/memories.routes.js) | Nội dung kỷ niệm và ảnh chỉ phản ánh quyền truy cập hiện tại, nên các phản hồi không được lưu vào bộ nhớ đệm. |
| [`backend/src/server.js`](../../backend/src/server.js) | Khởi động các tác vụ nền cùng tiến trình backend và giữ hàm dừng để dọn khi thoát. |
| [`backend/src/services/contact.service.js`](../../backend/src/services/contact.service.js) | Chuẩn hóa dữ liệu trước khi lưu. Model chịu trách nhiệm nhận biết mã gửi lặp và chọn mã biên nhận phù hợp. |
| [`backend/src/services/designs/qr-print.service.js`](../../backend/src/services/designs/qr-print.service.js) | Gắn thông số mật độ 300 ppi vào PNG thành phẩm để phần mềm in đọc đúng tỷ lệ. |
| [`backend/src/services/memories/content.service.js`](../../backend/src/services/memories/content.service.js) | Kiểm tra quyền trên dòng đơn và trạng thái thanh toán trước khi đọc hoặc sửa nội dung riêng. |
| [`backend/src/services/orders/qr-link.service.js`](../../backend/src/services/orders/qr-link.service.js) | Cấp liên kết kỷ niệm chỉ cho dòng SP7 trong giao dịch tạo đơn; các sản phẩm khác không tạo trang. |
| [`backend/src/utils/app-error.js`](../../backend/src/utils/app-error.js) | Chuẩn hóa lỗi nghiệp vụ bằng mã HTTP, mã lỗi và thông báo để lớp xử lý lỗi trả phản hồi nhất quán. |
| [`backend/src/utils/create-controller.js`](../../backend/src/utils/create-controller.js) | Chuyển phần dữ liệu HTTP cần thiết vào tầng nghiệp vụ và thống nhất cấu trúc phản hồi thành công. |
| [`backend/src/validators/contact.validator.js`](../../backend/src/validators/contact.validator.js) | Bắt buộc mã gửi hợp lệ và bỏ yêu cầu có dữ liệu trong trường bẫy. Chuẩn hóa email, điện thoại và mã đơn trước khi so sánh lần gửi lại. |
| [`backend/src/validators/memories/content.validator.js`](../../backend/src/validators/memories/content.validator.js) | Nội dung lưu gồm ảnh có thứ tự liên tiếp; một ID ảnh chỉ được xuất hiện một lần và không được gửi kèm trạng thái chia sẻ. |
| [`backend/src/validators/memories/qr-code.validator.js`](../../backend/src/validators/memories/qr-code.validator.js) | Mã QR của chủ đơn dùng cùng cách đọc phiên và mã dòng đơn với màn quản lý kỷ niệm. |
| [`backend/src/validators/memories/sharing.validator.js`](../../backend/src/validators/memories/sharing.validator.js) | Dùng chung phản hồi không khả dụng khi mã chia sẻ hoặc tham số ảnh không đạt định dạng. |
| [`backend/src/validators/uploads/access.validator.js`](../../backend/src/validators/uploads/access.validator.js) | Chuẩn hóa định danh tệp trong yêu cầu đọc riêng; quyền đối với tệp được xác nhận ở tầng xử lý. |
| [`backend/tests/admin-contacts-ui.test.js`](../../backend/tests/admin-contacts-ui.test.js) | Dữ liệu phân trang mô phỏng tách từng lô; số liệu tổng chỉ được đối chiếu sau khi đọc hết các cursor. |
| [`backend/tests/config.test.js`](../../backend/tests/config.test.js) | Dùng cấu hình và phiên giả để kiểm tra mặc định, lỗi biến môi trường và quyền truy cập mà không cần SQL thật. |
| [`backend/tests/contact.test.js`](../../backend/tests/contact.test.js) | Khởi động HTTP thử với tầng lưu giả lập để kiểm tra luồng biểu mẫu và quyền đọc hộp thư. |
| [`backend/tests/health-diagnostics.test.js`](../../backend/tests/health-diagnostics.test.js) | Dùng lỗi SQL mô phỏng để đối chiếu phân loại và cách tách nhật ký kỹ thuật khỏi phản hồi công khai. |
| [`backend/tests/memories.test.js`](../../backend/tests/memories.test.js) | Dịch vụ cơ sở dữ liệu và kho ảnh được thay bằng fixture để kiểm tra điều kiện chủ đơn, ảnh và trạng thái chia sẻ. |
| [`contact.html`](../../contact.html) | Các câu hỏi ngắn hỗ trợ ngay tại trang Liên hệ; liên kết chuyển sang trang Hướng dẫn khi khách cần xem đầy đủ. |
| [`css/contact.css`](../../css/contact.css) | Bảng màu và các thành phần nền chỉ áp dụng trong trang Liên hệ. |
| [`css/memory.css`](../../css/memory.css) | Kiểu dùng chung cho màn biên tập và màn xem kỷ niệm. |
| [`js/cart/snowfall.js`](../../js/cart/snowfall.js) | Số bông tuyết thay đổi theo chiều rộng và tùy chọn giảm chuyển động; đồng thời tạm dừng khi thẻ bị ẩn. |
| [`js/core/not-implemented.js`](../../js/core/not-implemented.js) | Tạo lỗi nhất quán để nơi gọi nhận biết chức năng giao diện chưa có xử lý. |
| [`js/memory/presentation.js`](../../js/memory/presentation.js) | Uốn tiêu đề theo từng dòng mà trình duyệt thực sự xuống hàng. Kiểm tra lại sau khi font sẵn sàng hoặc vùng hiển thị đổi kích thước. |
| [`js/memory/view.js`](../../js/memory/view.js) | Dùng mã chia sẻ cho người nhận; dùng mã dòng đơn cho chủ đơn đã đăng nhập. Hai nhánh đọc hai API riêng. |
| [`memory-edit.html`](../../memory-edit.html) | Hiện trạng thái tải, lỗi hoặc yêu cầu đăng nhập trước khi mở biểu mẫu cho chủ đơn. |
| [`memory.html`](../../memory.html) | Cùng một trang sử dụng cổng thông báo khi liên kết chia sẻ không mở được hoặc người dùng chưa đăng nhập. |
| [`product-detail-02.html`](../../product-detail-02.html) | Đường dẫn cũ của sản phẩm 2. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail-03.html`](../../product-detail-03.html) | Đường dẫn cũ của sản phẩm 3. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail-04.html`](../../product-detail-04.html) | Đường dẫn cũ của sản phẩm 4. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail-05.html`](../../product-detail-05.html) | Đường dẫn cũ của sản phẩm 5. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail-06.html`](../../product-detail-06.html) | Đường dẫn cũ của sản phẩm 6. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail-07.html`](../../product-detail-07.html) | Đường dẫn cũ của sản phẩm 7. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail-08.html`](../../product-detail-08.html) | Đường dẫn cũ của sản phẩm 8. Chuyển sang trang chi tiết dùng chung và giữ mã sản phẩm trong URL. |
| [`product-detail.html`](../../product-detail.html) | Vùng gallery và thông tin mua hàng chỉ mở sau khi API trả đúng sản phẩm. Các hook tải ảnh và chuyển Studio nằm trong vùng này. |

## Tệp đã có chú giải nhưng cần giải thích thêm tại luồng

| Tệp | Vị trí và nội dung đã bổ sung |
| --- | --- |
| [`js/studio/canvas.js`](../../js/studio/canvas.js) | Ảnh mới được phủ kín ô theo hình học ban đầu, sau đó giới hạn vị trí để không lộ mép trống khi kéo hoặc phóng to. Lớp nền có thể dùng màu hoặc ảnh. Kích thước ảnh nền theo khung thiết kế, độc lập với lớp ảnh người dùng. |
| [`js/studio/page.js`](../../js/studio/page.js) | Khôi phục cấu hình của phiên bản đã chọn trước khi đồng bộ ảnh, các lớp và lịch sử thao tác của thiết kế. Khi đến từ giỏ, lấy đúng thiết kế và phiên bản gắn trên dòng giỏ. Nếu dòng chưa có thiết kế, thử phục hồi ảnh đang chờ theo mã dòng. |
| [`js/product-detail/studio-handoff.js`](../../js/product-detail/studio-handoff.js) | Chuẩn bị dữ liệu Studio từ trang sản phẩm. Giữ mã sản phẩm, lựa chọn và ngữ cảnh dòng giỏ để bước tiếp theo mở đúng thiết kế. Khi chuyển giỏ trình duyệt, giữ khóa dòng từ dữ liệu hiện có để kết quả được gắn lại đúng cấu hình. |
| [`js/product-detail/photo-upload.js`](../../js/product-detail/photo-upload.js) | Khôi phục ảnh đang chờ của đúng dòng giỏ; giữ thứ tự và kiểm tra lại dữ liệu cũ trước khi cho khách tiếp tục. Xác minh các ảnh đã chọn trước khi bàn giao. Giữ các ảnh hợp lệ trong trạng thái hiện tại nếu một lượt tải chưa hoàn tất. |
| [`js/cart-storage.js`](../../js/cart-storage.js) | Định danh dòng giỏ theo sản phẩm, tùy chọn đã chuẩn hóa và ghi chú để chỉ gộp các dòng cùng cấu hình. Đọc được dữ liệu cũ nhưng bỏ dòng không hợp lệ. Khi đã có danh mục, tính lại giá và nhãn theo sản phẩm hiện tại trước khi ghi lại giỏ. |
| [`js/cart/server-cart.js`](../../js/cart/server-cart.js) | Đọc lý do chặn từ dòng hoặc nhóm được chọn để hướng khách tới bước hoàn thiện phù hợp, kể cả khi chưa có một dòng chỉ định. Lấy lại ngữ cảnh dòng tại lúc bấm vì danh sách có thể đã đổi sau khi tải hoặc sửa giỏ. |
| [`js/cart/cart/server-cart.js`](../../js/cart/cart/server-cart.js) | Gắn một bộ xử lý lên danh sách để thao tác vẫn hoạt động sau khi các thẻ dòng được dựng lại. Xử lý thay đổi trên đúng dòng và loại trường vừa thao tác, tránh dùng dữ liệu của thẻ đã bị thay trong lần tải lại. |
| [`js/account/header.js`](../../js/account/header.js) | Dựng thanh tài khoản từ trạng thái phiên. Phiên khách và quản trị có đích điều hướng riêng trước khi cập nhật thông báo hoặc ảnh đại diện. |
| [`js/account/profile.js`](../../js/account/profile.js) | Chặn gửi lặp khi đang đổi mật khẩu. Giữ dữ liệu biểu mẫu cho lỗi có thể sửa và xử lý riêng khi máy chủ báo phiên hết hiệu lực. Khóa thao tác hồ sơ trong lúc lưu, phản ánh dữ liệu do máy chủ trả về rồi mới cập nhật trạng thái hiển thị. |
| [`js/admin/dashboard.js`](../../js/admin/dashboard.js) | Quy đổi các điểm dữ liệu theo số ngày và thang đo của chỉ số; bảng dữ liệu đi kèm dùng cùng tập điểm với biểu đồ. Tính điểm gần nhất từ vị trí người dùng trên biểu đồ. Tách khỏi lượt vẽ để dữ liệu gốc không đổi khi rê chuột. |
| [`js/admin/contacts.js`](../../js/admin/contacts.js) | Hủy lượt đọc cũ khi nạp lại hộp thư. Chỉ áp dụng phản hồi còn cùng mã lượt tải và panel vẫn đang mở. Chỉ đổi dòng và số liệu tổng sau khi phản hồi xác nhận đúng yêu cầu; sau đó áp lại bộ lọc đang dùng. |
| [`js/admin/promotions.js`](../../js/admin/promotions.js) | Kiểm tra ngày, sản phẩm trùng lịch và mức giảm trước khi khóa biểu mẫu, để khách sửa lỗi tại đúng trường. Gửi thời gian theo ISO. Khi API từ chối, giữ bản nhập để chỉnh sửa thay vì bắt đầu lại. |
| [`js/admin/vouchers.js`](../../js/admin/vouchers.js) | Chọn thông điệp xác nhận và đường dẫn cập nhật theo thao tác xóa, tạm dừng hoặc kích hoạt voucher. Giờ nhập theo múi giờ Việt Nam rồi chuyển sang ISO. Phạm vi toàn bộ sản phẩm gửi danh sách rỗng; phạm vi theo sản phẩm phải có ID hợp lệ. |
| [`js/admin/print.js`](../../js/admin/print.js) | Danh sách công việc lấy trang và bộ lọc từ panel hiện tại. Phản hồi cũ bị bỏ qua khi người dùng đổi mục hoặc tải thêm lượt khác. |
| [`js/admin/orders.js`](../../js/admin/orders.js) | Chuẩn hóa bộ lọc ngày/trạng thái trước lúc đọc dữ liệu và quay về trang đầu khi người quản trị thay đổi điều kiện. Hành động gửi theo mã đơn và nút hiện tại; sau khi ghi thành công, mở lại dữ liệu chi tiết thay vì đoán trạng thái mới. |
| [`js/admin/product-detail.js`](../../js/admin/product-detail.js) | Kiểm tra dữ liệu biểu mẫu trước khi ghi; phản ánh lỗi về đúng trường và giữ phần đã nhập nếu yêu cầu thất bại. |
| [`js/admin/reviews.js`](../../js/admin/reviews.js) | Mỗi lượt tải mang mã riêng. Bỏ phản hồi lỗi thời khi người quản trị đổi bộ lọc hoặc rời panel để dữ liệu không ghi đè. Khóa thao tác đang ghi và chỉ đổi trạng thái hoặc nội dung phản hồi khi máy chủ trả về đúng bản ghi. |
| [`js/checkout/result.js`](../../js/checkout/result.js) | Tùy trạng thái đơn và lần giao dịch đang xác minh, chỉ dựng thao tác thanh toán hoặc theo dõi mà khách có thể thực hiện lúc này. |
| [`js/order-history/render.js`](../../js/order-history/render.js) | Quyết định nút hiển thị theo dữ liệu đơn và vận chuyển, gồm tải thành phẩm, theo dõi và các thao tác sau mua. |
| [`js/reviews/product-reviews.js`](../../js/reviews/product-reviews.js) | Giữ riêng trạng thái đang tải, lỗi và danh sách rỗng. Trang hiện tại và thứ tự các đánh giá đi theo dữ liệu phản hồi. |
| [`backend/src/validators/designs/persistence.validator.js`](../../backend/src/validators/designs/persistence.validator.js) | Kiểm tra cấu trúc canvas theo sản phẩm và số ô đã lưu. Không để lớp ảnh, chữ hay sticker vượt ngoài schema mà các bộ dựng hiểu được. Tạo mới phải có định danh mẫu và cấu hình hợp lệ. Khi sửa, giữ liên hệ với thiết kế và phiên bản gốc để kiểm tra đúng dữ liệu. |
| [`backend/src/services/uploads/receive.service.js`](../../backend/src/services/uploads/receive.service.js) | Giành quyền xác minh trước khi sao chép tệp. Yêu cầu gửi lại có thể đọc kết quả sẵn sàng, nhưng không được xử lý song song lượt đang giữ quyền. Đọc và kiểm tra nội dung từ bản đích. Chỉ cập nhật trạng thái sẵn sàng khi mục đích, kiểu và kích thước khớp dữ liệu khai báo. |
| [`backend/src/services/designs/export.service.js`](../../backend/src/services/designs/export.service.js) | Đối chiếu từng ô với ảnh nguồn đã lưu đúng phiên bản. Tệp từ canvas gửi lên không thể thay thế liên kết ảnh nguồn trong SQL. Gửi lại đúng cặp tệp xem trước và tệp in là cùng một yêu cầu; cặp khác phải tạo phiên bản mới để giữ bản đã xuất. |
| [`backend/src/services/orders/print-file.service.js`](../../backend/src/services/orders/print-file.service.js) | Mỗi tiến trình chỉ chạy một lượt quét. Đánh dấu các dòng hết số lần thử trước khi lấy lô còn chờ hoặc quá hạn giữ quyền xử lý. Chỉ bật bộ quét khi kho tệp đã cấu hình. Hàm dừng hủy lịch quét tiếp theo khi tiến trình đóng. |
| [`backend/src/services/orders/state.service.js`](../../backend/src/services/orders/state.service.js) | Chỉ cho chuyển từ đúng bước liền trước khi đơn đã thanh toán, không có yêu cầu hủy đang chờ. Bắt đầu sản xuất cần đúng bản thiết kế hoặc thành phẩm của từng dòng. Bàn giao và hoàn tất dựa vào trạng thái vận chuyển. |
| [`backend/src/services/cart/items.service.js`](../../backend/src/services/cart/items.service.js) | Kiểm tra yêu cầu trước khi khóa dữ liệu giỏ. Dòng cá nhân hóa gắn với phiên bản hoặc bộ thành phần của đúng sản phẩm. Khi cập nhật, giữ nguyên định danh dòng giỏ và kiểm tra lựa chọn đã lưu cùng phiên bản mới trước khi ghi. |
| [`backend/src/services/cart/read.service.js`](../../backend/src/services/cart/read.service.js) | Giá và phụ phí lấy từ danh mục hiện hành. Nếu lựa chọn không còn hiệu lực hoặc thiếu, giữ dòng trong giỏ và báo khách cập nhật. Giá và dữ liệu thiết kế là hai bước riêng. Tình trạng ảnh, phiên bản và các thành phần quyết định dòng có thể vào checkout hay chưa. |
| [`backend/src/services/vouchers/management.service.js`](../../backend/src/services/vouchers/management.service.js) | Chuẩn hóa kiểu, mức giảm, giới hạn, thời gian và sản phẩm áp dụng trước khi vào giao dịch. Biểu thị cận không đặt bằng null theo hợp đồng API. |
| [`backend/src/services/assets/management.service.js`](../../backend/src/services/assets/management.service.js) | Thêm hoặc sửa metadata tài nguyên đều đi qua kiểm tra phiên bản và hồ sơ nguồn. Chỉ kiểm tra file tải lên khi đầu vào có tham chiếu phù hợp. Tách thay đổi trạng thái khỏi sửa metadata để mỗi thao tác ghi giữ đúng hạn chế của tài nguyên đang được dùng. |
| [`backend/database/create-tables.sql`](../../backend/database/create-tables.sql) | Nhóm địa bàn giao hàng đặt trước tài khoản để các bảng nghiệp vụ có thể tham chiếu tỉnh và vùng. Nhóm tài nguyên và phiên bản thiết kế: lưu tệp và mẫu trước khi tạo các bảng tham chiếu cấu hình của người dùng. |
| [`backend/database/verify-schema.sql`](../../backend/database/verify-schema.sql) | Đọc loại sai khác theo từng tập kết quả: bảng hoặc cột còn thiếu, bất nhất metadata và ràng buộc hoặc chỉ mục cần kiểm tra. |
| [`backend/database/queries/admin-dashboard.sql`](../../backend/database/queries/admin-dashboard.sql) | Các nhóm truy vấn bên dưới đọc điều kiện riêng của từng nguồn dữ liệu. Kiểm tra bảng trước để dùng được trên môi trường chưa đủ migration. Chỉ đọc lượt thanh toán cần đối soát ở tập cảnh báo này; doanh thu được tổng hợp ở nhóm chỉ số trước đó. |
| [`backend/database/verify-studio-templates-assets.sql`](../../backend/database/verify-studio-templates-assets.sql) | Đối chiếu tài nguyên và liên kết file sau khi rà cấu hình template. Các bảng có thể đang thiếu ở môi trường chưa áp dụng phần tài nguyên. Chỉ đối chiếu metadata file khi đã có đủ hai bảng để kết quả phân biệt thiếu bản ghi với thiếu schema. |
| [`scripts/verify-studio-assets.cjs`](../../scripts/verify-studio-assets.cjs) | Đối chiếu cấu hình của mẫu với kích thước, số ô và vùng bắt buộc theo sản phẩm. Báo sai khác ở mục cụ thể để dễ sửa đầu vào. Kiểm tra ảnh xem trước theo cùng thông tin tài nguyên; tách lỗi file khỏi lỗi mô tả mẫu. |
| [`scripts/check-project.js`](../../scripts/check-project.js) | Chỉ quét tệp thuộc phạm vi dự án để đối chiếu mã và liên kết; các thư mục được loại nằm ngoài tài nguyên do nhóm duy trì. Đối chiếu danh sách script của các trang với thứ tự nạp do tài liệu kiến trúc quy định. |
| [`backend/scripts/seed-admin-print-local.js`](../../backend/scripts/seed-admin-print-local.js) | Chỉ tạo dữ liệu thử sau khi xác nhận đúng môi trường. Các mẫu được gắn tiền tố định danh để dễ đối chiếu lượt chạy. Tra mẫu thiết kế hiện có trước khi tạo fixture. Mỗi phiên bản tạo đúng tham chiếu mà màn sản xuất dùng để phân biệt tình trạng tệp. |
| [`backend/tests/studio-page.test.js`](../../backend/tests/studio-page.test.js) | Tạo PNG tối thiểu cho kiểm thử metadata đầu ra mà không cần ảnh của khách hoặc phiên trình duyệt thật. Kiểm tra cấu trúc trang và đường dẫn tài nguyên bằng HTML render local. Các ca xử lý canvas dùng dữ liệu mô phỏng ở phần trên. |

## Tệp đã Việt hóa chú giải hoặc đề mục tiếng Anh

| Tệp | Ví dụ sau Việt hóa |
| --- | --- |
| [`about.html`](../../about.html) | 1. Phần mở đầu |
| [`docs/ai-development-skills/scripts/verify-installation.cjs`](../ai-development-skills/scripts/verify-installation.cjs) | Kiểm tra phiên bản nguồn đã chốt và các bản sao mà công cụ tìm thấy tại thư mục riêng. |
| [`backend/database/migrations/026-admin-studio-assets.sql`](../../backend/database/migrations/026-admin-studio-assets.sql) | Migration 026: thông tin mô tả tài nguyên Studio và liên kết với sản phẩm. |
| [`backend/database/migrations/designs-seed.sql`](../../backend/database/migrations/designs-seed.sql) | Tạo bản nháp Studio thử cho khách A và sản phẩm 7, có thể chạy lại. |
| [`backend/scripts/seed-admin-print-local.js`](../../backend/scripts/seed-admin-print-local.js) | Chỉ tạo dữ liệu kiểm thử đã định rõ; giữ nguyên schema, giao dịch thật và kho tệp đang vận hành. |
| [`backend/src/services/assets/template-seed-license.js`](../../backend/src/services/assets/template-seed-license.js) | Đường dẫn nguồn chưa đủ để xác nhận giấy phép. Nếu thiếu minh chứng, giữ tài nguyên ở trạng thái chờ. |
| [`backend/src/services/recommendations/recommendation-score.service.js`](../../backend/src/services/recommendations/recommendation-score.service.js) | A. Mức liên quan tìm kiếm: từ khóa thật và ý định quà tặng. |
| [`backend/tests/admin-assets-ui.test.js`](../../backend/tests/admin-assets-ui.test.js) | Nếu vẫn chọn cùng tệp, dùng lại tệp đã tải khi thử lưu lại sau lỗi. |
| [`backend/tests/admin-contacts-browser.cjs`](../../backend/tests/admin-contacts-browser.cjs) | Máy chủ dữ liệu mô phỏng cho trình duyệt; dùng phiên, email và dữ liệu thử riêng, không gọi Azure. |
| [`backend/tests/admin-pr69-dependencies-local.integration.js`](../../backend/tests/admin-pr69-dependencies-local.integration.js) | Chạy có chủ đích trên cơ sở dữ liệu local riêng, dùng thông tin thử và máy chủ có bản PR67 kèm bản sửa tìm kiếm. |
| [`backend/tests/admin-print-sql.integration.js`](../../backend/tests/admin-print-sql.integration.js) | Kiểm thử SQL riêng theo yêu cầu; bản ghi mẫu chưa có tệp R2 nên không được tính là tải tệp thật. |
| [`backend/tests/admin-reviews-browser.cjs`](../../backend/tests/admin-reviews-browser.cjs) | Kiểm tra riêng trên Edge qua CDP với phản hồi mô phỏng, dùng dữ liệu và phiên thử. |
| [`backend/tests/admin-reviews-local.integration.js`](../../backend/tests/admin-reviews-local.integration.js) | Kiểm thử tích hợp thực của PR67 cho API, đăng nhập, SQL và R2; cần danh mục dữ liệu thử được cấp riêng. |
| [`backend/tests/admin-shell.test.js`](../../backend/tests/admin-shell.test.js) | Kiểm thử hồi quy tích hợp khu Tổng quan, Thanh toán và Vận chuyển trong khung quản trị. |
| [`backend/tests/admin-users-local.integration.js`](../../backend/tests/admin-users-local.integration.js) | Kiểm thử tích hợp API, giao diện và xác thực của PR67 bằng cơ sở dữ liệu cùng danh mục thử riêng. |
| [`backend/tests/admin-vouchers-ui.test.js`](../../backend/tests/admin-vouchers-ui.test.js) | jsdom không mô phỏng đầy đủ hộp thoại native; ca này kiểm tra trạng thái mở và đóng. |
| [`backend/tests/deployment.test.js`](../../backend/tests/deployment.test.js) | Trên Windows, dùng junction để kiểm tra đường dẫn vượt khỏi thư mục cho phép mà không cần quyền tạo symlink cho tệp. |
| [`backend/tests/product-promotions.test.js`](../../backend/tests/product-promotions.test.js) | Một yêu cầu danh sách và một yêu cầu đọc lựa chọn của sản phẩm. |
| [`backend/tests/studio-catalog-media.test.js`](../../backend/tests/studio-catalog-media.test.js) | Font đã ngừng sử dụng không còn trong danh mục đang hoạt động. |
| [`backend/tests/studio-workflow.test.js`](../../backend/tests/studio-workflow.test.js) | Giỏ cho phép lưu bản nháp để chỉnh sau; chỉ cho thanh toán khi cả hai tệp đã sẵn sàng. |
| [`css/about.css`](../../css/about.css) | TRANG GIỚI THIỆU MEMORIA LAB |
| [`css/admin-contacts.css`](../../css/admin-contacts.css) | Chỉ áp dụng cho hộp thư Liên hệ, không đổi bố cục chung của quản trị. |
| [`css/admin-motion.css`](../../css/admin-motion.css) | Hiệu ứng giới hạn trong khung quản trị; tách các phép biến đổi để giữ vị trí điều khiển. |
| [`css/admin-payments-shipping.css`](../../css/admin-payments-shipping.css) | Kiểu riêng của chi tiết thanh toán; hộp thoại vận chuyển tiếp tục dùng bố cục chung. |
| [`css/brand-footer.css`](../../css/brand-footer.css) | CHÂN TRANG DÙNG CHUNG CỦA MEMORIA LAB |
| [`css/studio-preview.css`](../../css/studio-preview.css) | Điều chỉnh lớp trang trí hộp thoại và ảnh đại diện ông già Noel |
| [`css/style.css`](../../css/style.css) | Thanh điều hướng đầu trang |
| [`js/admin/contacts.js`](../../js/admin/contacts.js) | API phân trang bằng cursor và chưa trả tổng số hoặc lọc chủ đề. |
| [`js/admin/orders-xlsx.js`](../../js/admin/orders-xlsx.js) | Mỗi trang có tối đa 20 đơn. Lưu năm thành phần OOXML trong tệp Excel ở dạng không nén. |
| [`js/admin/orders.js`](../../js/admin/orders.js) | Nếu API giao hàng lỗi, vẫn giữ chi tiết đơn để người quản trị xem. |
| [`js/admin/print-files.js`](../../js/admin/print-files.js) | API liệt kê tệp của PR #49 trả về {files:[...]}, khác cấu trúc {success,data} của trang công việc sản xuất. |
| [`js/product-detail/studio-handoff.js`](../../js/product-detail/studio-handoff.js) | Kiểm tra khả năng ghi sessionStorage trước khi tạo dòng giỏ, tránh để lại dòng không nhận được dữ liệu bàn giao. |
| [`scripts/check-project.js`](../../scripts/check-project.js) | Ví dụ và liên kết của công cụ bên thứ ba giữ nguyên theo nguồn. Tính toàn vẹn của phiên bản đã chốt được kiểm tra riêng. |

## Tệp đã bổ sung dấu tiếng Việt

| Tệp | Phạm vi |
| --- | --- |
| [`backend/database/migrations/008-studio-template-background-value.sql`](../../backend/database/migrations/008-studio-template-background-value.sql) | Thứ tự chạy sau migration nạp mẫu Studio. |
| [`backend/database/migrations/auth-seed-accounts.sql`](../../backend/database/migrations/auth-seed-accounts.sql) | Điều kiện chạy bộ dữ liệu thử, tham số và xử lý khi trùng tài khoản. |
| [`backend/database/migrations/auth-sessions.draft.sql`](../../backend/database/migrations/auth-sessions.draft.sql) | Điều kiện áp dụng bản thảo, xác minh và hoàn tác khi có lỗi. |
| [`backend/database/migrations/auth-verify.sql`](../../backend/database/migrations/auth-verify.sql) | Phạm vi chỉ đọc và cách diễn giải kết quả đối chiếu cột. |

## Kiểm tra

- Đối chiếu 120 tệp trước và sau khi bỏ chú giải bằng trình phân tích JavaScript, HTML và bộ đọc CSS, SQL. Kết quả giữ nguyên cấu trúc thực thi và nội dung hiển thị.
- Quét lại 842 tệp mã do nhóm duy trì. Tất cả 51 tệp đã có chú giải. Các đoạn ghi mã trạng thái hoặc tên kỹ thuật được giữ theo cách gọi trong mã.
- Mốc kiểm thử HTML cập nhật ở ba trang `about.html`, `contact.html` và `product-detail.html` vì phép đối chiếu hiện tại lưu cả chú giải HTML.
- Node.js 24 chạy 1.053 ca kiểm thử, đạt 1.050 ca, 0 lỗi và 3 ca SQL được bỏ qua theo điều kiện môi trường.
