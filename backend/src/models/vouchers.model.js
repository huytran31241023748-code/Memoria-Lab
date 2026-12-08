// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./vouchers/voucher.model"),
  ...require("./vouchers/usage.model"),
};
