const service = require("../../services/memories/qr-code.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createMemoryQr: createController(service.createMemoryQr),
};
