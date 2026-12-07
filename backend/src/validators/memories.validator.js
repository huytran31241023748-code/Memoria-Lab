// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./memories/content.validator"),
  ...require("./memories/sharing.validator"),
  ...require("./memories/qr-code.validator"),
};
