# Kiểm thử tích hợp Assets với R2 thật

## Kết quả cập nhật

- R2-ASSETS-01: Codex đã kiểm tra kết nối thật bằng một PNG 68 byte với khóa UUID riêng; ghi/đọc byte khớp/xóa/xác minh object không còn đều đạt. Không ghi SQL trong ca này; không suy ra các ca UI từ kết quả kết nối.
- Upload/lưu/xem lại ảnh và retry chọn file B sau lỗi lưu file A: người dùng tự thử và báo đạt. Các ca tạo phiên bản template mới và chặn thay file đã có lịch sử được nhắc riêng; người dùng tiếp tục xác nhận đã thử đủ và đạt. Ghi nhận phạm vi chức năng tương ứng R2-ASSETS-02–06 theo xác nhận người dùng; không tự bổ sung kết quả từng bước con, định dạng font, ID hoặc response không được cung cấp.
- Chưa có kết quả bổ sung riêng cho R2-ASSETS-07 trong đợt R2 này; giữ bằng chứng phân quyền trước đó theo đúng môi trường đã ghi. Chưa áp dụng Azure. Không có ảnh UI mới; không dùng ảnh từ lượt trước làm bằng chứng cho lượt này.

## Lịch sử chuẩn bị trước khi có cấu hình

Chưa chạy ca R2 thật. Kiểm tra cấu hình Assets local xác nhận thiếu cả `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`; chỉ kiểm tra trạng thái có/không, không xuất giá trị. Đã yêu cầu người dùng bổ sung cấu hình local được phép dùng hoặc cung cấp đường dẫn file local sẵn có. Không lấy kết quả R2 của module/tài khoản khác làm bằng chứng cho Assets.

Giao diện sau ba bản sửa đã được người dùng xác nhận đạt riêng. Các ca SQL rollback và jsdom đã đạt không thay cho các ca tích hợp bên dưới.

## Điều kiện chạy

- Dùng server Assets `http://127.0.0.1:3114`, instance `PhuCuong\SQLEXPRESS02`, DB riêng `MemoriaLab_CuongGD3_AdminAssets`. Đối chiếu danh tính SQL trước thao tác ghi; không dùng Azure hoặc DB Dashboard.
- File cấu hình riêng phải được Git bỏ qua; giữ nguyên SQL và cổng 3114. Khóa/secret/cookie/URL ký không đưa vào log, ảnh hay hồ sơ công khai.
- R2 được người phụ trách cho phép dùng để thử Assets; giữ private. Không đổi policy, CORS hoặc quyền khóa/bucket để làm ca thử đạt. Nếu quyền hiện có không đủ thì ghi lỗi và dừng phần phụ thuộc.
- Dùng PNG/JPEG/WebP và TTF/OTF có nguồn/license đã xác nhận từ repo, không dùng ảnh khách hoặc dữ liệu cá nhân. SVG có sẵn chỉ dùng làm tài nguyên tĩnh; API không nhận SVG upload mới.
- Admin sử dụng phiên đăng nhập hợp lệ. Kiểm tra browser do người dùng tự thực hiện; Codex không mở/điều khiển browser hoặc lấy cookie từ phiên của người dùng.

## Ca kiểm thử theo thứ tự

| Mã ca | Thao tác | Kết quả cần đối chiếu | Người thực hiện |
| --- | --- | --- | --- |
| R2-ASSETS-01 | PUT rồi đọc đúng một object ảnh mẫu dưới khóa thử có UUID riêng; xóa đúng object đó sau kiểm tra | Byte đọc lại khớp; xác nhận object thử đã xóa; không truy cập object có sẵn khác | Codex qua backend khi đủ cấu hình |
| R2-ASSETS-02 | Admin upload PNG và font qua API Assets | HTTP 201; file_id thực; files.purpose=studio_asset; ready; ảnh có kích thước đúng; font hợp lệ không cần kích thước | API tự động khi có thông tin đăng nhập thử local riêng; hoặc người dùng thao tác UI |
| R2-ASSETS-03 | Tạo tài nguyên với mã thử duy nhất và file vừa upload; mở preview và catalog | Mapping/license đúng; media trả đúng byte/MIME; không lộ storage key hoặc URL ký | API/SQL và người dùng tự kiểm tra UI |
| R2-ASSETS-04 | Upload file A; gây lỗi lưu có kiểm soát bằng mapping sai; sửa mapping và chọn file B; lưu lại. Thử riêng bỏ chọn file hoặc đổi khi upload đang chờ | Lưu dùng file B; không dùng lại ID A; bỏ chọn không giữ ID upload cũ; đổi khi đang chờ không lưu file cũ | Người dùng tự kiểm tra UI; Codex đối chiếu API/SQL được cung cấp |
| R2-ASSETS-05 | Dùng sticker thử trong thiết kế thử đã lưu rồi thử thay file của sticker đó | design_version_assets có tham chiếu đúng; API trả 409 ASSET_FILE_IN_HISTORY; file cũ giữ nguyên; metadata/trạng thái vẫn sửa được | API/SQL và người dùng tự kiểm tra Studio |
| R2-ASSETS-06 | Tạo template thử v1 từ cấu hình chuẩn SP6; upload preview mới và đổi nền hợp lệ để tạo v2 của chính mã thử | Trả version mới; v1/config/file/mapping cũ giữ nguyên; v2 dùng preview mới; không chỉnh các mã template chính | API/SQL và người dùng tự kiểm tra form |
| R2-ASSETS-07 | Guest/Customer gọi thao tác quản trị; thử file giả MIME; đọc media nguồn riêng tư ngoài Assets | Guest 401; Customer 403; file sai bị từ chối; không cấp quyền đọc ảnh khách | API tự động khi có tài khoản thử local phù hợp |

Ca 01 chỉ xác nhận đường backend–R2. Nó không xác nhận ca 02–07, browser CORS, Studio export hoặc Azure đã đạt. Nếu không có thông tin đăng nhập thử local dành cho tự động, người dùng tự đăng nhập và thao tác UI; không tạo cookie giả hoặc bỏ qua xác thực để thử API.

## Dữ liệu thử và kết thúc

- Đặt mã tài nguyên/template thử có tiền tố `QA_R2_` và hậu tố duy nhất cho mỗi lượt. Ghi ID thực tế từ API/SQL, không gán cứng theo DB khác.
- Lưu đúng ID/khóa của object do lượt kiểm tra tạo vào hồ sơ local được Git bỏ qua nếu cần dọn; không liệt kê rồi xóa theo tiền tố toàn bucket.
- Object dùng riêng cho ca kết nối 01 được xóa theo đúng khóa vừa tạo. Với file đã lưu vào SQL hoặc được thiết kế tham chiếu, không tự xóa object/row; ngừng cung cấp tài nguyên thử và ghi ID cần quản lý theo chính sách lưu/xóa được duyệt. Rollback SQL không tự xóa object R2.
- Mỗi ca ghi môi trường, bản mã, bước thực tế, HTTP/mã lỗi và đối chiếu SQL vào ket-qua.csv; lỗi vào loi-va-kiem-tra-lai.csv. Tách kết quả backend/API/SQL khỏi kết quả người dùng kiểm tra browser. Không ghi “đạt” khi chưa chạy.
- Giữ server 3114 chạy sau khi nạp cấu hình phù hợp; báo URL và checklist cho người dùng tự kiểm tra. Chưa stage/commit/push.
