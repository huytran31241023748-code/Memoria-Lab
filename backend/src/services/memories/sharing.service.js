const { notImplemented } = require("../../utils/app-error");
// Huy: chỉ đọc nội dung được chia sẻ, không ảnh nguồn/đơn. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function getSharedMemory(command) {
  throw notImplemented("chỉ đọc nội dung được chia sẻ, không ảnh nguồn/đơn");
}
module.exports = { getSharedMemory };
