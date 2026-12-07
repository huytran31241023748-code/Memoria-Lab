const service = require("../../services/shipping/quote.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  quoteShipping: createController(service.quoteShipping),
};
