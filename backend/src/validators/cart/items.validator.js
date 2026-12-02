const { notImplemented } = require("../../utils/app-error");
// Quyên: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function addCartItem(input) {
  throw notImplemented(
    "kiểm tra đầu vào thêm/đổi/xóa dòng với định danh thiết kế",
  );
}
function updateCartItem(input) {
  throw notImplemented(
    "kiểm tra đầu vào thêm/đổi/xóa dòng với định danh thiết kế",
  );
}
function removeCartItem(input) {
  throw notImplemented(
    "kiểm tra đầu vào thêm/đổi/xóa dòng với định danh thiết kế",
  );
}
module.exports = { addCartItem, updateCartItem, removeCartItem };
