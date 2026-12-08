# Quy trình nộp tài liệu và nhánh chức năng

`main` là bản tích hợp. Thay đổi chỉ gồm nội dung tài liệu được cập nhật trực tiếp trên `main`; thay đổi mã, cấu hình, SQL, test hoặc tài nguyên chạy dùng nhánh chức năng và Pull Request. Tài liệu đi kèm thay đổi mã nằm trong cùng PR. Công việc trên nhánh lấy từ `main` hiện hành, tên nhánh theo chức năng/nội dung sửa.
Các nhánh theo buổi và nhánh cũ được giữ để tra cứu; không dùng bảng người phụ trách cũ cho phân công cuối kỳ.

## Tài liệu thuần nội dung

```sh
git switch main
git pull --ff-only origin main
# Sửa và kiểm tra tài liệu.
git add <tep-tai-lieu-thuc-su-da-sua>
git commit -m "docs: cập nhật tài liệu"
git push origin main
```

## Thay đổi mã hoặc cấu hình

```sh
git switch main
git pull --ff-only origin main
git switch -c feature/account-auth
# Sửa và kiểm tra phần tài khoản.
git add <tep-thuc-su-da-sua>
git commit -m "feat: thêm xác thực tài khoản"
git push -u origin feature/account-auth
```

Trên GitHub chọn **Compare & pull request**, base `main`, compare nhánh vừa push. Điền mẫu PR.
Khi chưa xong nhưng cần cung cấp đầu vào, gửi link nhánh/commit và ghi **bản nháp**, không giả đã merge.
Người nhận chỉ bắt đầu phần phụ thuộc khi đầu vào đã có phiên bản dùng được, không chỉ có tên file.

## Tên và phạm vi

| Tiền tố | Ví dụ | Dùng khi |
| --- | --- | --- |
| `feature/` | `feature/product-catalog`, `feature/studio-editor`, `feature/order-checkout` | Phát triển chức năng |
| `refactor/` | `refactor/functional-modules` | Chia lại mã theo trách nhiệm, giữ hành vi |
| `fix/` | `fix/order-total`, `fix/print-version` | Sửa lỗi xác định |
| `test/` | `test/checkout-integration` | Bổ sung kiểm thử |
| `chore/` | `chore/project-structure` | Cấu trúc, công cụ, cấu hình |
| `release/` | `release/final-acceptance` | Chuẩn bị bản phát hành đã được giao |

Không có tên người hoặc `task-1`, `giai-doan-2` trong tên nhánh. Mỗi PR mã/cấu hình có phạm vi rõ và README nhánh.
Tệp dùng chung chỉ một người sửa chính; người khác gửi yêu cầu/đầu vào. Không force-push nhánh của người khác.
Vercel theo dõi `main` làm Production; nhánh chức năng dùng Preview khi dự án đã được kết nối. Kiểm tra Preview và quyền trước merge; không tạo mỗi người một cấu hình triển khai riêng. Thay đổi SQL áp dụng bằng script riêng, không mặc định tự chạy khi merge.
Sau merge, ghi commit và trạng thái triển khai thực tế; branch có file không chứng minh tính năng đã hoàn thành.

README `main` giữ tổng quan; hướng dẫn chi tiết của nhánh đặt vào tài liệu module trước merge để không ghi đè tổng quan.

## Vai trò nhánh và đợt đồng bộ tài liệu 07/12

Nhánh tách các thay đổi để kiểm tra/review trước khi gộp; sau merge, main chứa nội dung đó và lịch sử đóng góp. Nhánh không phải bản dự án triển khai riêng bắt buộc. Riêng đợt đồng bộ tài liệu phân công 07/12, trưởng nhóm yêu cầu cập nhật trực tiếp main. Quy trình chức năng/fix của các thành viên vẫn dùng nhánh và PR; không dùng quyền cập nhật tài liệu này để tự sửa code hoặc bỏ review chức năng.
