// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./shipping/rate.model"),
  ...require("./shipping/shipment.model"),
  ...require("./shipping/ward.model"),
};
