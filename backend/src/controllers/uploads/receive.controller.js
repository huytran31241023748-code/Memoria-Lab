const service = require("../../services/uploads/receive.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  receiveUpload: createController(service.receiveUpload),
};
