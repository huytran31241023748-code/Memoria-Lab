// Điểm nối truy vấn theo thực thể; schema nghiệp vụ chưa được xác nhận.
module.exports = {
  ...require("./products/product.model"),
  ...require("./products/variant.model"),
};
