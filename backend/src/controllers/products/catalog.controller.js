// Controller endpoint danh sách sản phẩm công khai; giao nghiệp vụ catalog cho service qua createController.
const service = require("../../services/products/catalog.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listProducts: createController(service.listProducts),
};
