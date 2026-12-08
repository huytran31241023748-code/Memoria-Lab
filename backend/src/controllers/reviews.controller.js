// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./reviews/read.controller"),
  ...require("./reviews/submission.controller"),
  ...require("./reviews/moderation.controller"),
};
