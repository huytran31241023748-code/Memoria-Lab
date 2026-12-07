// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./designs/design.model"),
  ...require("./designs/version.model"),
  ...require("./designs/print-file.model"),
};
