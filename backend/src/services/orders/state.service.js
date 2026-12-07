const { notImplemented } = require("../../utils/app-error");
// Quyên: kiểm tra quyền/điều kiện chuyển trạng thái đơn. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function transitionOrder(command) {
  throw notImplemented("kiểm tra quyền/điều kiện chuyển trạng thái đơn");
}
module.exports = { transitionOrder };
