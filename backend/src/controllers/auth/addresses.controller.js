const service = require("../../services/auth/addresses.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAddresses: createController(service.listAddresses),
  createAddress: createController(service.createAddress),
  updateAddress: createController(service.updateAddress),
  deleteAddress: createController(service.deleteAddress),
};
