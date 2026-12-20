// Controller endpoint chi tiết sản phẩm; chuyển việc xác thực ID và lấy dữ liệu cho service.
const service = require("../../services/products/detail.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getProduct: createController(service.getProduct),
};
