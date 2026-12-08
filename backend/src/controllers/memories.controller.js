// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./memories/content.controller"),
  ...require("./memories/sharing.controller"),
  ...require("./memories/qr-code.controller"),
};
