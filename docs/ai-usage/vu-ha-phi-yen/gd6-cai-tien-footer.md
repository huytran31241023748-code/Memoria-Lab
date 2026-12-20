# AI Usage Log — Xây dựng và hoàn thiện Shared Footer cho website Memoria Lab

## 19/12/2026: Phân tích, thiết kế và triển khai Shared Footer — ChatGPT

- **Task:** Sử dụng ChatGPT hỗ trợ phân tích, thiết kế, xây dựng và hoàn thiện thành phần Footer dùng chung (Shared Footer) cho website Memoria Lab. Mục tiêu là chuẩn hóa cấu trúc Footer giữa các trang, hạn chế việc lặp lại mã HTML, CSS và JavaScript, đồng thời đảm bảo khả năng bảo trì, tái sử dụng và đồng bộ giao diện trên toàn bộ website.

- **Bối cảnh thực hiện:** Footer ban đầu được triển khai trực tiếp trong từng trang HTML, dẫn đến việc cấu trúc và nội dung Footer phải được quản lý riêng lẻ tại nhiều vị trí. Khi cần thay đổi nội dung, bố cục hoặc hiệu ứng hiển thị, thành viên phát triển phải chỉnh sửa nhiều file khác nhau. Vì vậy, nhóm cần xây dựng một thành phần Footer tập trung để các trang có thể sử dụng chung một cấu trúc và cơ chế hiển thị.

- **Phạm vi hỗ trợ:** ChatGPT được sử dụng để hỗ trợ khảo sát mã nguồn dự án, phân tích các thành phần giao diện hiện có, đề xuất phương án tổ chức component dùng chung, xây dựng mã nguồn HTML, CSS và JavaScript, hướng dẫn tích hợp vào từng trang HTML và điều chỉnh giao diện dựa trên kết quả hiển thị thực tế.

### 1. Phân tích cấu trúc mã nguồn và xác định phạm vi triển khai

- Hỗ trợ đọc và phân tích mã nguồn dự án Memoria Lab từ file ZIP được cung cấp, tập trung vào các thành phần liên quan trực tiếp đến Footer và những tài nguyên cần thiết để triển khai Footer dùng chung.
- Khảo sát cấu trúc thư mục và xác định vị trí của các file HTML, CSS và JavaScript có liên quan.
- Xác định các trang đang sử dụng Footer riêng lẻ, từ đó đánh giá phạm vi cần thay đổi khi chuyển sang cơ chế Shared Footer.
- Phân tích mối quan hệ giữa Footer, các file CSS thương hiệu, JavaScript dùng chung và những module chức năng đã tồn tại.
- Đối chiếu cấu trúc Footer giữa các trang thông thường và các trang thuộc khu vực Memory để nhận diện những thành phần có thể tái sử dụng.
- Xác định yêu cầu giữ nguyên những chức năng hiện có của từng trang trong quá trình thay thế Footer, tránh ảnh hưởng đến các module không thuộc phạm vi triển khai.
- Đề xuất phương án tổ chức Footer theo hướng tập trung mã nguồn tại một file HTML dùng chung, kết hợp với JavaScript chịu trách nhiệm tải và khởi tạo component.

### 2. Thiết kế cấu trúc HTML cho Footer dùng chung

- Hỗ trợ xây dựng file `site-footer.html` làm nơi lưu trữ cấu trúc HTML thống nhất của Footer.
- Tổ chức nội dung Footer thành các khu vực có chức năng riêng biệt, bao gồm:
  - Khu vực nhận diện thương hiệu Memoria Lab.
  - Logo và thông điệp thương hiệu.
  - Phần mô tả ngắn về nền tảng và các dịch vụ của website.
  - Danh mục sản phẩm.
  - Thông tin và liên kết hỗ trợ.
  - Thông tin liên hệ và các kênh kết nối với thương hiệu.
  - Khu vực bản quyền ở cuối Footer.
- Hỗ trợ xây dựng hệ thống class CSS có tiền tố `site-footer__` nhằm phân biệt các thành phần bên trong Footer và thuận tiện cho việc định dạng.
- Sử dụng các thuộc tính và cấu trúc HTML phù hợp để phân chia khu vực nội dung, hỗ trợ khả năng responsive và thuận tiện cho việc truy xuất bằng JavaScript.
- Bổ sung các thuộc tính `data-*` cần thiết để JavaScript có thể nhận diện vị trí hiển thị Footer và cập nhật dữ liệu danh mục sản phẩm.
- Tổ chức các liên kết điều hướng đến những trang tương ứng trong website, đảm bảo người dùng có thể truy cập các khu vực chức năng từ Footer.
- Tập trung nội dung Footer tại một nguồn duy nhất nhằm giảm thiểu tình trạng trùng lặp mã nguồn và sai khác nội dung giữa các trang.

### 3. Xây dựng JavaScript để tải và khởi tạo Shared Footer

- Hỗ trợ xây dựng file `js/components/footer.js` nhằm triển khai cơ chế tải Footer dùng chung vào các trang HTML.
- Thiết kế cơ chế xác định đường dẫn đến file `site-footer.html` dựa trên vị trí của file JavaScript component.
- Sử dụng cơ chế tải nội dung HTML từ file dùng chung và đưa nội dung vào vị trí được đánh dấu bằng thuộc tính `data-site-footer`.
- Tách biệt quá trình tải cấu trúc Footer khỏi nội dung chính của từng trang, giúp các trang chỉ cần khai báo vị trí hiển thị và nạp component.
- Bổ sung cơ chế kiểm tra sự tồn tại của module API sản phẩm trước khi thực hiện thao tác lấy dữ liệu danh mục.
- Hỗ trợ tổ chức các hàm xử lý riêng biệt cho những nhiệm vụ như tải Footer, đồng bộ danh mục sản phẩm và khởi tạo hiệu ứng tuyết.
- Sử dụng cơ chế xử lý bất đồng bộ để các tác vụ tải dữ liệu danh mục và khởi tạo hiệu ứng trang trí không cần phụ thuộc tuần tự vào nhau.
- Hướng đến việc hạn chế ảnh hưởng của lỗi ở một tác vụ phụ đến khả năng hiển thị các thành phần Footer còn lại.

### 4. Tích hợp dữ liệu danh mục sản phẩm từ API

- Hỗ trợ phân tích cách thức sử dụng module API sản phẩm hiện có trong dự án để tận dụng nguồn dữ liệu danh mục thay vì duy trì danh sách tĩnh độc lập trong Footer.
- Tích hợp module `js/core/products-api.js` vào quá trình đồng bộ dữ liệu của Footer.
- Xây dựng cơ chế gọi API danh mục sản phẩm thông qua phương thức `categories()` đã được cung cấp bởi module API.
- Sử dụng dữ liệu trả về để cập nhật tên danh mục và liên kết điều hướng tương ứng trong Footer.
- Thiết kế cơ chế ánh xạ dữ liệu danh mục với các phần tử HTML được đánh dấu bằng thuộc tính `data-category-link`.
- Hướng đến việc đảm bảo tên danh mục hiển thị tại Footer có thể đồng bộ với dữ liệu danh mục được quản lý trong hệ thống.
- Xây dựng liên kết điều hướng đến trang sản phẩm theo từng danh mục, sử dụng tham số truy vấn URL để xác định danh mục cần hiển thị.
- Bổ sung xử lý đối với trường hợp dữ liệu danh mục không có sẵn để tránh hiển thị các liên kết không hợp lệ.
- Tận dụng API hiện có nhằm giảm thiểu việc tạo thêm nguồn dữ liệu trùng lặp và duy trì tính nhất quán giữa khu vực Footer với chức năng quản lý, hiển thị sản phẩm.

### 5. Tái sử dụng hiệu ứng tuyết từ khu vực Memory

- Hỗ trợ khảo sát module hiệu ứng trang trí hiện có tại `js/memory/festive-effects.js`.
- Xác định hàm `fillMemorySnow()` là chức năng tạo các phần tử tuyết có thể tái sử dụng cho nhiều khu vực giao diện.
- Đề xuất tận dụng module hiệu ứng tuyết hiện tại thay vì xây dựng thêm một hệ thống hiệu ứng tuyết độc lập dành riêng cho Footer.
- Tích hợp cơ chế import hàm `fillMemorySnow()` từ module Memory vào JavaScript của Shared Footer.
- Sử dụng lại hệ thống class và các biến CSS phục vụ hoạt ảnh tuyết, bao gồm các thuộc tính điều khiển vị trí, kích thước, thời gian chuyển động, độ mờ và hướng chuyển động của từng bông tuyết.
- Hỗ trợ điều chỉnh số lượng phần tử tuyết dựa trên kích thước màn hình nhằm cân bằng hiệu ứng trang trí và mức độ phù hợp khi hiển thị trên các thiết bị khác nhau.
- Sử dụng `IntersectionObserver` để kiểm soát trạng thái hoạt động của hiệu ứng khi Footer đi vào hoặc ra khỏi vùng hiển thị.
- Bổ sung xử lý đối với tùy chọn `prefers-reduced-motion` của hệ điều hành nhằm hạn chế chuyển động đối với người dùng có nhu cầu giảm hiệu ứng hoạt ảnh.
- Tái sử dụng hiệu ứng tuyết có sẵn giúp duy trì sự đồng nhất về phong cách trang trí giữa khu vực Memory và Footer.
- Mục tiêu của phương án này là giảm trùng lặp mã nguồn, tận dụng tài nguyên hiện có và thuận tiện hơn khi cần điều chỉnh hiệu ứng trong tương lai.

### 6. Xây dựng và điều chỉnh CSS cho Footer

- Hỗ trợ bổ sung các quy tắc CSS phục vụ việc định dạng Footer tại `css/brand-footer.css`.
- Tổ chức bố cục Footer theo dạng lưới nhiều cột trên màn hình desktop.
- Phân chia khu vực thương hiệu, danh mục sản phẩm, thông tin hỗ trợ và thông tin liên hệ thành các nhóm nội dung riêng biệt.
- Thiết lập khoảng cách, kích thước, căn chỉnh và cách hiển thị các thành phần để đảm bảo tính cân đối trong bố cục.
- Bổ sung các quy tắc responsive để Footer có thể thích ứng với nhiều kích thước màn hình.
- Điều chỉnh số lượng cột và cách sắp xếp nội dung khi chuyển đổi giữa desktop, tablet và mobile.
- Thiết lập các thuộc tính về vị trí, lớp hiển thị và vùng chứa để hiệu ứng tuyết có thể xuất hiện phía sau nội dung Footer mà không che khuất văn bản hoặc liên kết.
- Tái sử dụng hình ảnh sticker bông tuyết hiện có trong thư mục tài nguyên của dự án.
- Sử dụng các quy tắc hoạt ảnh CSS để tạo chuyển động rơi cho các phần tử tuyết.
- Điều chỉnh phạm vi chuyển động theo chiều cao của Footer nhằm giúp hiệu ứng phù hợp với khu vực hiển thị thay vì phụ thuộc hoàn toàn vào chiều cao toàn bộ cửa sổ trình duyệt.
- Hỗ trợ tối ưu hiệu ứng bằng cách kiểm soát trạng thái chạy của animation theo vùng hiển thị.
- Định hướng giữ nguyên nhận diện thương hiệu, màu sắc và phong cách thiết kế chung của Memoria Lab trong quá trình bổ sung các quy tắc CSS.

### 7. Điều chỉnh typography và căn chỉnh nội dung Footer

- Hỗ trợ điều chỉnh kiểu chữ của các tiêu đề nhóm nội dung trong Footer nhằm tạo sự phân cấp rõ ràng giữa tiêu đề và các liên kết bên dưới.
- Thay đổi font chữ của các tiêu đề như “Danh mục sản phẩm”, “Thông tin & hỗ trợ” và “Kết nối với chúng tôi” sang font `Playfair Display`.
- Sử dụng selector `.site-footer .site-footer__title` để giới hạn phạm vi áp dụng font chữ trong khu vực Footer, tránh ảnh hưởng đến những thành phần khác của website.
- Giữ nguyên kiểu chữ của các liên kết, mô tả thương hiệu và thông tin liên hệ để duy trì sự phân biệt giữa các cấp độ nội dung.
- Hỗ trợ điều chỉnh trọng lượng font chữ để các tiêu đề có độ nổi bật phù hợp với phong cách nhận diện.
- Điều chỉnh khu vực bản quyền ở cuối Footer thông qua các selector `.site-footer__bottom` và `.site-footer__copyright`.
- Bổ sung thuộc tính căn giữa nội dung để thông tin bản quyền được hiển thị cân đối theo chiều ngang.
- Giữ nguyên nội dung thông báo bản quyền và thông điệp thương hiệu, chỉ thay đổi cách trình bày.

### 8. Tích hợp Shared Footer vào các trang HTML

- Hỗ trợ xác định cách thay thế Footer được khai báo trực tiếp trong từng trang bằng một phần tử chứa có thuộc tính `data-site-footer`.
- Hướng dẫn tích hợp component thông qua việc khai báo file JavaScript `js/components/footer.js` tại cuối trang HTML.
- Sử dụng thuộc tính `defer` để trì hoãn việc thực thi script cho đến khi quá trình phân tích HTML hoàn tất.
- Hướng dẫn giữ nguyên những script JavaScript hiện có của từng trang nhằm hạn chế ảnh hưởng đến các chức năng độc lập.
- Thực hiện hướng dẫn tích hợp theo từng file để thành viên có thể kiểm soát thay đổi và dễ dàng phát hiện sai sót.
- Các trang đã được hướng dẫn tích hợp trong phạm vi thực hiện ban đầu gồm:
  - `index.html`.
  - `products.html`.
  - `memory.html`.
  - `memory-edit.html`.
- Đối với các trang thuộc khu vực Memory, hỗ trợ xác định phần tử hiệu ứng tuyết cũ nằm bên trong Footer để tránh duy trì đồng thời hai hệ thống hiệu ứng sau khi chuyển sang component dùng chung.
- Định hướng tiếp tục áp dụng cấu trúc tích hợp thống nhất cho những trang HTML còn lại có sử dụng Footer.
- Việc triển khai được chia thành từng trang thay vì thay thế hàng loạt để hạn chế nguy cơ xóa nhầm nội dung hoặc ảnh hưởng đến các chức năng hiện có.

### 9. Hỗ trợ quy trình Git và quản lý thay đổi mã nguồn

- Hướng dẫn kiểm tra nhánh Git hiện tại bằng lệnh `git branch --show-current`.
- Hướng dẫn sử dụng `git status` để xác định các file đã được tạo mới hoặc chỉnh sửa trong quá trình triển khai.
- Hỗ trợ xác định những file thuộc phạm vi Shared Footer cần được đưa vào staging.
- Hướng dẫn sử dụng `git add` để đưa các file liên quan vào khu vực chuẩn bị commit.
- Hướng dẫn kiểm tra lại danh sách file đã staging nhằm hạn chế việc đưa nhầm những thay đổi không thuộc phạm vi công việc vào commit.
- Đề xuất nội dung commit message theo quy ước Conventional Commits, sử dụng tiền tố `feat` để mô tả việc bổ sung chức năng Shared Footer.
- Hướng dẫn sử dụng `git commit` để ghi nhận thay đổi và `git push origin HEAD` để đẩy commit lên nhánh tương ứng trên remote repository.
- Hỗ trợ thành viên hiểu rõ trình tự kiểm tra, staging, commit và push thay đổi trong quá trình phát triển tính năng.

### 10. Kết quả và giá trị đạt được

- Xây dựng phương án tổ chức Footer theo mô hình component dùng chung, tập trung cấu trúc HTML tại file `site-footer.html`.
- Xây dựng JavaScript component tại `js/components/footer.js` để hỗ trợ tải và khởi tạo Footer trên các trang.
- Bổ sung CSS phục vụ bố cục, typography, responsive và hiệu ứng trang trí tại `css/brand-footer.css`.
- Tích hợp cơ chế lấy dữ liệu danh mục sản phẩm thông qua module API hiện có của dự án.
- Tái sử dụng hàm tạo hiệu ứng tuyết từ module `js/memory/festive-effects.js` thay vì phát triển một cơ chế tạo tuyết độc lập.
- Bổ sung khả năng kiểm soát hiệu ứng tuyết theo vùng hiển thị và tùy chọn giảm chuyển động.
- Điều chỉnh font chữ tiêu đề các nhóm Footer sang Playfair Display.
- Căn giữa nội dung bản quyền ở cuối Footer.
- Hướng đến việc đồng bộ giao diện Footer trên toàn bộ các trang sử dụng chung component.
- Giảm thiểu việc lặp lại cấu trúc HTML và các quy tắc định dạng Footer giữa nhiều trang.
- Tạo điều kiện thuận lợi hơn cho việc cập nhật nội dung, điều chỉnh giao diện và bảo trì trong các giai đoạn phát triển tiếp theo.

### 11. Kiểm chứng và giới hạn sử dụng AI

- ChatGPT được sử dụng với vai trò công cụ hỗ trợ phân tích mã nguồn, đề xuất giải pháp kỹ thuật, xây dựng đoạn mã và hướng dẫn triển khai; không thay thế vai trò phát triển, đánh giá và quyết định kỹ thuật của thành viên dự án.
- Các đề xuất mã nguồn được xây dựng dựa trên cấu trúc dự án và những file được cung cấp trong quá trình làm việc.
- Thành viên cần đối chiếu tên file, đường dẫn, class CSS, cấu trúc HTML và phương thức API với mã nguồn thực tế trước khi áp dụng.
- Những thay đổi đối với Footer được thực hiện theo từng file để giảm thiểu nguy cơ ảnh hưởng đến các thành phần khác của website.
- Cần kiểm tra khả năng tải `site-footer.html`, đường dẫn script, kết quả gọi API danh mục và khả năng hiển thị Footer trên các trang sau khi tích hợp.
- Cần kiểm tra các trường hợp API không trả về dữ liệu hoặc gặp lỗi để đảm bảo những thành phần giao diện còn lại vẫn hoạt động phù hợp.
- Cần đánh giá hiệu ứng tuyết trên các kích thước màn hình khác nhau, đặc biệt là khả năng hiển thị, mức độ che phủ nội dung và hiệu suất khi animation hoạt động.
- Cần kiểm tra các trạng thái responsive, khả năng đọc nội dung, điều hướng liên kết và mức độ nhất quán về typography.
- Việc AI đề xuất mã nguồn không đồng nghĩa với việc toàn bộ mã được chấp nhận hoặc đưa vào sản phẩm cuối cùng mà không qua đánh giá.
- Kết quả hiển thị và tính đúng đắn của chức năng cần được thành viên kiểm tra trực tiếp trong môi trường chạy dự án.
- AI Usage Log ghi nhận quá trình sử dụng công cụ hỗ trợ phát triển, không hàm ý rằng mọi nội dung được đề xuất đều đã được kiểm thử tự động hoặc xác nhận hoàn toàn không có lỗi.

### 12. Bàn giao

- Bàn giao cấu trúc HTML Footer dùng chung tại `site-footer.html`.
- Bàn giao JavaScript component tại `js/components/footer.js`.
- Bàn giao và cập nhật các quy tắc CSS tại `css/brand-footer.css`.
- Tận dụng module hiệu ứng tuyết hiện có tại `js/memory/festive-effects.js`.
- Hướng dẫn tích hợp component vào các trang HTML thuộc phạm vi triển khai.
- Cung cấp hướng dẫn quản lý thay đổi mã nguồn bằng Git để phục vụ quá trình commit và push lên repository của dự án.
- Các thành phần được xây dựng nhằm phục vụ việc chuẩn hóa giao diện, nâng cao khả năng tái sử dụng và hỗ trợ bảo trì Footer trong quá trình phát triển website Memoria Lab.

**Lưu ý về phạm vi hoàn thành:** Tại thời điểm ghi nhận, component dùng chung và các điều chỉnh giao diện đã được xây dựng; việc tích hợp đã được thực hiện theo hướng dẫn trên một số trang gồm `index.html`, `products.html`, `memory.html` và `memory-edit.html`. Các trang còn lại cần tiếp tục được tích hợp và kiểm tra trước khi xác nhận hoàn thành việc triển khai Shared Footer trên toàn bộ website.
