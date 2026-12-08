// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./reviews/read.service"),
  ...require("./reviews/submission.service"),
  ...require("./reviews/moderation.service"),
};
