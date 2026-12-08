const service = require("../../services/reviews/submission.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  submitReview: createController(service.submitReview),
};
