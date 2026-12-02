const { notImplemented } = require("../../utils/app-error");
// Kim Anh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function createProduct(input) {
  throw notImplemented("kiểm tra đầu vào quản lý dữ liệu sản phẩm cho Admin");
}
function updateProduct(input) {
  throw notImplemented("kiểm tra đầu vào quản lý dữ liệu sản phẩm cho Admin");
}
function archiveProduct(input) {
  throw notImplemented("kiểm tra đầu vào quản lý dữ liệu sản phẩm cho Admin");
}
module.exports = { createProduct, updateProduct, archiveProduct };
