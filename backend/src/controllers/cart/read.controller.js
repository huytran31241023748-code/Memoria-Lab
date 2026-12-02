const service = require("../../services/cart/read.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getCart: createController(service.getCart),
};
