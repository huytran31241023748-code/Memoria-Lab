const service = require("../../services/products/management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAdminProducts: createController(service.listAdminProducts),
  readAdminProduct: createController(service.readAdminProduct),
  createProduct: createController(service.createProduct),
  updateProduct: createController(service.updateProduct),
  archiveProduct: createController(service.archiveProduct),
  setRemoval: createController(service.setRemoval),
  readSummary: createController(service.readSummary),
};
