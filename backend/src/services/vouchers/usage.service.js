const { notImplemented } = require("../../utils/app-error");
// Cường: giữ/trừ/hoàn lượt an toàn theo chính sách. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function reserveVoucherUsage(command) {
  throw notImplemented("giữ/trừ/hoàn lượt an toàn theo chính sách");
}
async function releaseVoucherUsage(command) {
  throw notImplemented("giữ/trừ/hoàn lượt an toàn theo chính sách");
}
module.exports = { reserveVoucherUsage, releaseVoucherUsage };
