# Cập nhật Wishlist cho khách chưa đăng nhập

- Codex hỗ trợ sửa PR #55 theo quyết định của Huy: khách chưa đăng nhập được thêm và bỏ yêu thích ngay tại trang sản phẩm.
- Danh sách khách được giữ trên trình duyệt khi tải lại trang. Danh sách tài khoản vẫn dùng API riêng theo phiên và giữ nguyên quyền truy cập.
- Kiểm thử mô phỏng thao tác thêm/bỏ, tải lại trang và đổi phiên. Thay đổi này không cần thêm migration SQL cho khách chưa đăng nhập.
