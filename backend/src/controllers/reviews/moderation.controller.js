const service = require("../../services/reviews/moderation.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  moderateReview: createController(service.moderateReview),
  listAdminReviews: createController(service.listAdminReviews),
};
