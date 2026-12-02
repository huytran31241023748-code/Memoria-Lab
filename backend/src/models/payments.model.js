// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./payments/attempt.model"),
  ...require("./payments/event.model"),
  ...require("./payments/cod-collection.model"),
};
