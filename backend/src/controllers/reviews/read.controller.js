const service = require("../../services/reviews/read.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listReviews: createController(service.listReviews),
  listOwnOrderReviews: createController(service.listOwnOrderReviews),
};
