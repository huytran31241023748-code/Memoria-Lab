const { notImplemented } = require("../../utils/app-error");
// Kim Anh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function getProduct(input) {
  throw notImplemented(
    "kiểm tra đầu vào chi tiết, lựa chọn và giá của sản phẩm",
  );
}
module.exports = { getProduct };
