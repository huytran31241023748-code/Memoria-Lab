// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./memories/content.service"),
  ...require("./memories/sharing.service"),
  ...require("./memories/qr-code.service"),
};
