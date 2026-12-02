// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./orders/order.model"),
  ...require("./orders/order-item.model"),
  ...require("./orders/snapshot.model"),
  ...require("./orders/state-history.model"),
};
