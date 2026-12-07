const service = require("../../services/products/detail.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getProduct: createController(service.getProduct),
};
