// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./auth/account.model"),
  ...require("./auth/address.model"),
  ...require("./auth/reset-token.model"),
};
