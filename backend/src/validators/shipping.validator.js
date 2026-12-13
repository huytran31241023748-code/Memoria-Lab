// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./shipping/quote.validator"),
  ...require("./shipping/tracking.validator"),
  ...require("./shipping/ward.validator"),
};
