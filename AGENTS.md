# Project Instructions for AI

## Bộ skill AI dùng chung và quyết định hiện hành

Đọc [hướng dẫn AI Development Skills](ai-development-skills/README.md) và [quy tắc áp dụng](ai-development-skills/PROJECT-INTEGRATION.md) khi làm nhiệm vụ phát triển. Superpowers được cài theo repository tại `.agents/skills/` và `.claude/skills/`, nguồn gốc tại `ai-development-skills/superpowers/`. Bắt đầu bằng `using-superpowers` rồi chỉ đọc skill liên quan. Skill không tự cấp quyền merge, deploy, chạy SQL hay dùng nhiều agent.

[Quyết định đã xác nhận ngày 10/12](ai-development-skills/PROJECT-CONTEXT.md) cập nhật scope sau các ghi chú lịch sử bên dưới: chỉ VNPay Sandbox, bỏ COD/duyệt/bản sửa sau mua; luồng chụp/upload, phân công và điều kiện đăng nhập theo bản này. Dùng quyết định mới khi có mâu thuẫn với mô tả cũ, không coi snapshot là bằng chứng chức năng đã hoàn thành. Giữ nguyên các quy tắc bảo mật, bảo toàn đóng góp và quyền thao tác hiện có. Nhiệm vụ hiện tại chỉ cài bộ skill trên nhánh để người dùng xem trước, không áp dụng scope mới vào mã nghiệp vụ.

> Cập nhật 02/12: công nghệ được nhóm xác nhận là HTML/CSS/JavaScript, Node.js/Express và SQL Server (SSMS quản trị). Lớp dữ liệu dùng `mssql`; Studio dùng Konva.js; ứng dụng triển khai trên Vercel, SQL Server và file bền vững đặt ở dịch vụ phù hợp bên ngoài runtime. Đọc `docs/quyet-dinh-ky-thuat.md`; giữ nguyên mọi sản phẩm và kết quả thành viên đã bàn giao. Phân công hiện hành ở `docs/ke-hoach/6-giai-doan.md`; bản đồ file ở `docs/architecture/file-map.md`. Theo cập nhật luồng nộp 07/12, tài liệu thuần nội dung lên thẳng `main`; thay đổi mã/cấu hình/SQL/test dùng nhánh theo chức năng và PR, không theo người hoặc mã task. Mọi bàn giao phân biệt GitHub, Báo cáo và Cả hai theo `docs/ban-giao/README.md`; mã/hình trên GitHub không thay nội dung báo cáo. Những chính sách nghiệp vụ còn mở vẫn cần đầu vào từ người phụ trách. Quyền thao tác GitHub chỉ áp dụng cho phạm vi người dùng đã giao rõ; không lấy quyền từ nhiệm vụ cũ để tự thực hiện ở nhiệm vụ mới.

## 1. Project context

Memoria Lab là dự án website thương mại điện tử quà tặng kỷ niệm cá nhân hóa của nhóm sinh viên môn Phát triển ứng dụng thương mại điện tử.

Sản phẩm chính gồm dải ảnh Photostrip, khung tranh Digital Scrapbook để bàn và thiệp cá nhân hóa. Website kết hợp Web Photobooth, Custom Studio, trang kỷ niệm truy cập qua QR và đặt in sản phẩm phẳng một mặt.

AI hỗ trợ phân tích, thiết kế, lập trình, giải thích, sửa lỗi, kiểm thử và tài liệu. Thành viên phụ trách phải kiểm tra, hiểu và chịu trách nhiệm về đầu ra trước khi tích hợp.

Tài liệu liên quan:

- [REQUIREMENTS.md](REQUIREMENTS.md): mục tiêu, phạm vi, vai trò, yêu cầu, nghiệm thu và các quyết định cần xác nhận.
- [PROJECT_PLAN.md](PROJECT_PLAN.md): phân công, tiến độ, công việc và rủi ro.
- [docs/business-workflow.md](docs/business-workflow.md): quy trình BW-01, dữ liệu, trạng thái và ngoại lệ.
- [docs/competitor-analysis.md](docs/competitor-analysis.md): khảo sát website và đề xuất áp dụng.
- [README.md](README.md): tổng quan dự án.

## 2. Scope

- Chỉ triển khai các chức năng đã được nhóm thống nhất trong REQUIREMENTS.md. Dùng tiêu chí nghiệm thu của từng FR/NFR làm căn cứ kiểm tra.
- Giữ tên dự án **Memoria Lab** nhất quán trong giao diện và tài liệu. Không tự đổi tên repository, đường dẫn hoặc mã yêu cầu khi chưa được đồng ý.
- Phạm vi hiện tại gồm TMĐT nền tảng; Photobooth webcam và tải ảnh dự phòng; Studio kéo thả ảnh/chữ/sticker, nền/lớp và preview 2D; lưu phiên bản thiết kế; QR/trang kỷ niệm; PNG phục vụ in; thanh toán, vận chuyển, voucher và Admin.
- Phương thức thanh toán đã chốt là **VNPay Sandbox và COD cho cả hàng bán sẵn lẫn hàng cá nhân hóa**. Không tự thêm điều kiện trả trước, đặt cọc hoặc hạn mức COD.
- Không tự đưa 3D, NFC, AI thiết kế, chỉnh sửa cộng tác thời gian thực, album nhiều trang phức tạp hoặc tự động điều khiển máy in vào phạm vi.
- Các mục Should không được tự nâng thành Must. Các đề xuất như video quá trình chụp và link tải tạm chỉ triển khai sau khi nhóm xác nhận.
- Các quyết định Qxx còn mở trong REQUIREMENTS.md phải được hỏi và chốt trước khi triển khai phần chính sách liên quan. Không tự đặt mức phí, giới hạn ảnh/chữ, thời hạn lưu, điều kiện hủy/hoàn hoặc quy tắc QR.
- Không tự chốt thư viện, framework, CSDL, dịch vụ lưu trữ hoặc gói trả phí khi lựa chọn kỹ thuật còn đang xem xét.
- Khi các tài liệu mâu thuẫn, chỉ rõ nội dung khác nhau và đề nghị nhóm xác nhận. Không âm thầm thay đổi phạm vi hoặc coi ý kiến AI là quyết định của nhóm.

## 3. Coding principles

- Giữ mã nguồn dễ đọc, dễ bảo trì và phù hợp kiến trúc, ngôn ngữ, quy ước hiện có của dự án.
- Không thay đổi kiến trúc lớn, schema dữ liệu hoặc giao tiếp API giữa các module khi chưa được nhóm đồng ý.
- Không tự ý xóa chức năng đang hoạt động, dữ liệu, test hoặc tài nguyên mà chức năng khác còn sử dụng.
- Ưu tiên thay đổi nhỏ, có thể kiểm tra; tránh sửa các phần không liên quan đến nhiệm vụ.
- Tái sử dụng thành phần và quy tắc đã có; không tạo nhiều công thức tính giá, phí hoặc voucher khác nhau ở các module.
- Backend phải tính lại giá, giảm giá và phí giao hàng; không tin số tiền do client gửi lên.
- Tách trạng thái xử lý đơn khỏi trạng thái thanh toán. COD chưa thu tiền không tự ngăn đơn cá nhân hóa hợp lệ được duyệt và sản xuất; VNPay chưa thành công hợp lệ không đủ điều kiện sản xuất.
- Lưu thiết kế đơn độc lập với thiết kế trong giỏ. Bản sửa phải có phiên bản và được duyệt lại; chỉ dùng đúng bản duyệt để xuất/tải file in.
- Phân biệt cấu hình thiết kế, preview/mockup và PNG phục vụ in. Không coi phóng to canvas là bảo đảm chất lượng in.
- Giữ tương thích dữ liệu và hợp đồng API đã thống nhất; thay đổi ảnh hưởng module khác phải có hướng cập nhật và kiểm tra tích hợp.
- Dùng thư viện/tài nguyên có nguồn và quyền sử dụng rõ ràng; không tự thêm dependency hoặc sao chép source không rõ license.

## 4. Workflow

### Trước khi sửa mã nguồn

1. Đọc nhiệm vụ/Issue, các tài liệu liên quan, mã nguồn hiện tại và hướng dẫn áp dụng cho phần cần sửa.
2. Phân tích hiện trạng, xác định mã yêu cầu, dữ liệu, quyền, module phụ thuộc và chức năng có thể bị ảnh hưởng.
3. Đề xuất phương án: mục tiêu, file dự kiến sửa, thay đổi dữ liệu/API nếu có, rủi ro và cách chạy/kiểm thử.
4. Chờ nhóm xác nhận phương án trước khi sửa. Nếu nhóm đã xác nhận rõ phương án và phạm vi trong nhiệm vụ hiện tại thì thực hiện trong giới hạn đó; hỏi lại khi phát sinh quyết định mới hoặc thay đổi vượt phạm vi đã duyệt.

### Khi thực hiện

1. Tài liệu thuần nội dung cập nhật trực tiếp trên `main`; thay đổi mã, cấu hình, SQL hoặc test làm trên nhánh chức năng và qua PR. Không tự hợp nhất hoặc đẩy thay đổi lên repository nếu chưa được giao quyền thực hiện.
   Khi người dùng chọn tự thao tác GitHub, chỉ hướng dẫn; không tự tạo nhánh, commit, push, mở PR hoặc merge.
2. Chỉ sửa phần đã được xác nhận. Khi gặp yêu cầu chưa rõ, lỗi dữ liệu hoặc phụ thuộc ngoài dự kiến, báo lại trước khi mở rộng thay đổi.
3. Kiểm tra phù hợp với thay đổi: chức năng chính, dữ liệu biên, trường hợp lỗi, quyền truy cập và tích hợp liên quan.
4. Không vô hiệu hóa kiểm tra bảo mật hoặc bỏ qua lỗi để làm test/demo có vẻ thành công.
5. Không tự triển khai, chạy migration có thể làm mất dữ liệu, mua dịch vụ hoặc chuyển sang thanh toán thật khi chưa được nhóm cho phép.

### Sau khi sửa mã nguồn

1. Giải thích những thay đổi đã thực hiện và lý do.
2. Nêu rõ các file đã sửa, mã yêu cầu và tác động tới dữ liệu/API/module khác nếu có.
3. Hướng dẫn chạy và kiểm thử; báo kết quả đã chạy, kết quả thực tế và bằng chứng phù hợp. Không ghi test thành công khi chưa chạy hoặc chưa có kết quả.
4. Báo cáo giới hạn, lỗi còn tồn, phần chưa kiểm tra và nội dung cần nhóm quyết định.
5. Đề xuất cập nhật tài liệu/Issue liên quan nếu thay đổi làm ảnh hưởng phạm vi, workflow hoặc kế hoạch; khai báo hỗ trợ AI theo đúng giai đoạn và phần việc.
   GĐ1 giữ nguyên tại AI_USAGE_LOG.md. Từ GĐ2, dùng docs/ai-usage/<ten-thanh-vien>/gd<so>-<phan-viec>.md, ví dụ docs/ai-usage/pham-dinh-quang/gd2-authentication.md; nộp cùng phần việc có sử dụng AI. Không chép thêm log GĐ2 vào file chung hoặc tự di chuyển khai báo của thành viên khác.
   Ghi ngắn: công cụ, yêu cầu, phần AI hỗ trợ, kết quả đã kiểm chứng và giới hạn. Gộp các lượt chỉnh cùng đầu việc; chi tiết ca thử/lỗi/bằng chứng để ở docs/kiem-thu. Không ghi hướng dẫn thao tác nộp GitHub vào khai báo AI. Giữ lịch sử GĐ1 và đóng góp của các thành viên khác.

## 5. Security

- Không đưa mật khẩu, API key, token, khóa VNPay hoặc chuỗi kết nối chứa secret vào mã nguồn, tài liệu công khai, dữ liệu demo hay thông báo lỗi.
- Sử dụng cấu hình môi trường và file cấu hình mẫu không chứa khóa thật; kiểm tra quy tắc bỏ qua file nhạy cảm trước khi commit.
- Không tự ý vô hiệu hóa xác thực, phân quyền, validation, kiểm tra chữ ký thanh toán hoặc cơ chế bảo vệ hiện có.
- Backend kiểm tra vai trò, quyền sở hữu và trạng thái tài nguyên trên từng thao tác; không chỉ ẩn nút ở giao diện.
- Không sử dụng ảnh, tài khoản, địa chỉ hoặc dữ liệu cá nhân thật khi chưa được phép. Không đưa dữ liệu nhạy cảm vào công cụ AI hoặc repository công khai.
- Kiểm tra file tải lên theo danh sách định dạng được phép, loại file thực và giới hạn đã chốt. Không tin riêng đuôi file hoặc Content-Type do client gửi; không tự mở thêm định dạng ngoài phạm vi.
- Bảo vệ ảnh nguồn, cấu hình thiết kế và file in riêng tư. UUID/tên file khó đoán không thay thế kiểm tra quyền truy cập.
- QR chỉ cung cấp nội dung được phép chia sẻ theo Q06; quyền xem trang kỷ niệm không cấp quyền đọc đơn, thanh toán hoặc ảnh nguồn riêng tư.
- Camera chỉ được dùng sau khi khách cho phép; dừng khi kết thúc sử dụng. Không ghi video hoặc thu âm ngầm; video vẫn là đề xuất chờ xác nhận.
- Xử lý văn bản theo ngữ cảnh hiển thị an toàn; phòng XSS, SQL injection, CSRF và truy cập tài nguyên trái quyền phù hợp kiến trúc được chọn.
- Xác thực kết quả VNPay ở backend, đối chiếu đơn/số tiền và chống ghi nhận lặp. Không coi trang trả về từ trình duyệt là bằng chứng đủ để ghi thanh toán thành công.
- Phân biệt giao dịch sandbox, dữ liệu demo và khoản thu thực tế. Không dùng kết quả thử để tuyên bố đã thu hoặc hoàn tiền thật.
- Quản lý file tạm, file mồ côi và thời hạn lưu/xóa theo chính sách đã duyệt; không tự xóa tài nguyên đơn đang cần xử lý. Rollback DB không tự hoàn tác file trên dịch vụ lưu trữ.
- Khi phát hiện rò rỉ dữ liệu, secret hoặc lỗ hổng, báo ngay cho người phụ trách; không tự che giấu, xóa bằng chứng hoặc công khai thông tin nhạy cảm.

## 6. Communication

- Nếu yêu cầu chưa rõ, hỏi lại trước khi triển khai; nêu cụ thể thông tin thiếu và phần công việc phụ thuộc vào câu trả lời.
- Phân biệt rõ dữ kiện đã xác nhận, nhận định kỹ thuật, phương án đề xuất và quyết định Qxx còn mở.
- Khi đề xuất thay đổi, giải thích lý do, ảnh hưởng và lựa chọn để nhóm quyết định. Không tự chuyển đề xuất thành chính sách đã chốt.
- Báo sớm nhiệm vụ bị chặn, xung đột tài liệu, nguy cơ mất dữ liệu hoặc rủi ro tiến độ; nêu đầu ra đã có và việc cần xử lý tiếp.
- Trình bày bằng tiếng Việt rõ ràng, giữ nguyên mã yêu cầu, tên file và thuật ngữ cần thiết. Nội dung giao diện phải phù hợp người sử dụng, không đưa chi tiết lập trình không cần thiết vào luồng khách hàng.
- Tài liệu nộp giảng viên viết trực tiếp theo cấu trúc yêu cầu; không thêm lời dẫn hội thoại, nhận xét về quá trình AI soạn hoặc tuyên bố kết quả chưa được kiểm chứng.
- Không tự liên hệ giảng viên, gửi thông báo cho thành viên hoặc đăng bình luận bên ngoài nếu chưa được nhóm giao thực hiện.

## Điều chỉnh phân công ngày 07/12

Từ GĐ2: Huy kiểm soát cấu trúc CSDL và thứ tự SQL; chủ module tự viết/kiểm thử script; Yến chuẩn bị mã mssql/pool, phụ trách upload/email và Figma. Huy tiếp nhận Word 3.3.6, Yến giữ 3.3.4. Theo docs/website-refinement.md khi giao việc giao diện; GĐ2 chỉ nền tương tác và phản hồi cơ bản, tinh chỉnh trang thuộc GĐ3. Giữ toàn bộ code, SQL và sản phẩm GĐ1 đã hoàn thành. Đợt đồng bộ tài liệu này được trưởng nhóm chỉ định cập nhật trực tiếp main; đây không phải thay đổi quy trình nhánh chức năng cho công việc tiếp theo.

### Làm rõ triển khai và kết nối thực tế

Huy trực tiếp đưa frontend/backend lên Vercel, thiết lập môi trường SQL Server dùng chung, quyền truy cập, cấu hình kết nối thực tế và biến môi trường; ghi commit/URL/kết quả thật. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và xử lý lỗi để Huy sử dụng; không làm thay hosting hoặc thiết lập kết nối SQL Server thực tế. Chủ module tự bàn code/SQL, biến cần dùng và cách kiểm tra. Không đưa secret lên GitHub.

Yến vẫn viết chính 3.3.4 về lớp kết nối, nhận bằng chứng cấu hình thực tế từ Huy ngày 04 để bổ sung ngày 05; Huy viết triển khai tại 3.11 và migration tại 3.3.6. Người viết báo cáo không đồng nghĩa người làm toàn bộ hạ tầng.

### Bổ sung 09/12 — Tự kiểm thử SQL riêng trước khi bàn giao

- Đối chiếu QUY ƯỚC CHUNG, QUAN TRỌNG GĐ2 và checklist hiện hành trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Dùng tên bảng/cột, dữ liệu và hạn đã chốt; không dùng lịch 04–05/12 còn sót để ghi hoàn thành.
- Chủ module tự chạy cấu trúc, seed và kiểm thử chức năng trên SQL Server riêng trước; không chờ Huy tạo bảng Azure mới bắt đầu. SSMS chỉ là công cụ quản trị. Kiểm tra máy chủ/database/tài khoản trong cấu hình thực tế: chạy code ở clone nhưng trỏ Azure vẫn đọc/ghi DB chung.
- SQL, seed, code và test phải khớp quy ước chung. Chạy đủ script phụ thuộc do chủ module cung cấp; thiếu thì ghi rõ phần bị chặn, không bỏ FK hoặc tạo bảng cha giả để báo đạt. ID sinh trên DB riêng không mặc định giống Azure.
- Nộp script đã thử tại backend/database/migrations/, cùng PR chức năng với code, seed và test. Ghi thứ tự/phụ thuộc, môi trường và phiên bản đã thử, mã dữ liệu cần dùng tiếp, cách kiểm tra, khả năng chạy lại và xử lý lỗi. Không tự tạo cấu trúc từ build/start/request.
- Huy rà/áp dụng bản đã thử lên Azure theo đợt và công bố file/commit, bảng, ID dữ liệu và phần còn thiếu tại migrations/README.md. Thành viên dùng tài khoản ứng dụng Azure chỉ đọc/ghi theo quyền được cấp, không tự sửa cấu trúc hoặc xóa dữ liệu chung. Chủ module tự kiểm thử tích hợp lại sau công bố sẵn sàng.
- Phân biệt test giả lập, SQL Server riêng và Azure/Vercel; ghi riêng môi trường, phiên bản, kết quả tại docs/kiem-thu/ket-qua.csv, lỗi tại docs/kiem-thu/loi-va-kiem-tra-lai.csv. Kết nối thành công không xác nhận schema/chức năng; SQL chạy được không xác nhận email, kho tệp hoặc VNPay sẵn sàng. Cấu hình riêng và secret không đưa vào repository.
