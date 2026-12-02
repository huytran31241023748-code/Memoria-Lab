const { notImplemented } = require("../../utils/app-error");
// Kim Anh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function listProducts(input) {
  throw notImplemented(
    "kiểm tra đầu vào danh sách, tìm kiếm, năm thuộc tính lọc và sắp xếp",
  );
}
module.exports = { listProducts };
