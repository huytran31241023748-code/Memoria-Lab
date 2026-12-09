const { requireUser } = require("./items.validator");
// Quyên: GET /api/cart chỉ đọc giỏ của tài khoản đang đăng nhập.
// Không nhận userId từ query/body: danh tính chỉ lấy từ phiên do bộ xác thực gắn vào req.user.
function getCart(input) {
  return { userId: requireUser(input) };
}
module.exports = { getCart };
