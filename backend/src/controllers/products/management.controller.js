const service = require("../../services/products/management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createProduct: createController(service.createProduct),
  updateProduct: createController(service.updateProduct),
  archiveProduct: createController(service.archiveProduct),
};
