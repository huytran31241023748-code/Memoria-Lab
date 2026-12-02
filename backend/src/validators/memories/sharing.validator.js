const { notImplemented } = require("../../utils/app-error");
// Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function getSharedMemory(input) {
  throw notImplemented(
    "kiểm tra đầu vào chỉ đọc nội dung được chia sẻ, không ảnh nguồn/đơn",
  );
}
module.exports = { getSharedMemory };
