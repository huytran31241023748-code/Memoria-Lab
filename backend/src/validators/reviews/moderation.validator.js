const { notImplemented } = require("../../utils/app-error");
// Kim Anh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function moderateReview(input) {
  throw notImplemented(
    "kiểm tra đầu vào quản lý đánh giá theo quy tắc đã chốt",
  );
}
module.exports = { moderateReview };
