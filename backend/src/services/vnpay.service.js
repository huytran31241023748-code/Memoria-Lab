// Điểm nối; tách chữ ký và chống ghi nhận lặp.
module.exports = {
  ...require("./payments/signature.service"),
  ...require("./payments/idempotency.service"),
};
