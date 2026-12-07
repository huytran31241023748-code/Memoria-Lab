const { notImplemented } = require("../../utils/app-error");
// Quyên: điều phối tạo đơn bằng transaction. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function createOrder(command) {
  throw notImplemented("điều phối tạo đơn bằng transaction");
}
module.exports = { createOrder };
