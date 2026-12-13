// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./shipping/quote.controller"),
  ...require("./shipping/tracking.controller"),
  ...require("./shipping/admin-shipment.controller"),
  ...require("./shipping/ward.controller"),
};
