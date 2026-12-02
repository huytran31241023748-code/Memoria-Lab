const { notImplemented } = require("../../utils/app-error");
// Quang: yêu cầu/hoàn tất khôi phục bằng token. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function requestPasswordReset(command) {
  throw notImplemented("yêu cầu/hoàn tất khôi phục bằng token");
}
async function completePasswordReset(command) {
  throw notImplemented("yêu cầu/hoàn tất khôi phục bằng token");
}
module.exports = { requestPasswordReset, completePasswordReset };
