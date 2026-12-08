const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function reserveVoucherUsage(input) {
  throw notImplemented(
    "kiểm tra đầu vào giữ/trừ/hoàn lượt an toàn theo chính sách",
  );
}
function releaseVoucherUsage(input) {
  throw notImplemented(
    "kiểm tra đầu vào giữ/trừ/hoàn lượt an toàn theo chính sách",
  );
}
module.exports = { reserveVoucherUsage, releaseVoucherUsage };
