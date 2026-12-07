const service = require("../../services/products/catalog.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listProducts: createController(service.listProducts),
};
