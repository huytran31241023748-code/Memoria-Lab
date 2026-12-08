const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function calculateDashboard(input) {
  throw notImplemented(
    "kiểm tra đầu vào chỉ số theo trạng thái/thời gian, tách Sandbox và tiền thu",
  );
}
module.exports = { calculateDashboard };
