const { notImplemented } = require("../../utils/app-error");
// Quyên: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function createOrderSnapshot(input) {
  throw notImplemented(
    "kiểm tra đầu vào bản lưu giá, địa chỉ, lựa chọn và thiết kế lúc đặt",
  );
}
module.exports = { createOrderSnapshot };
