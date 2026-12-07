const { notImplemented } = require("../../utils/app-error");
// Kim Anh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function submitReview(input) {
  throw notImplemented(
    "kiểm tra đầu vào điều kiện đã mua, quyền và nội dung đánh giá",
  );
}
module.exports = { submitReview };
