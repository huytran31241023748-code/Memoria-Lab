const { AppError } = require("../../utils/app-error");
const validator = require("../../validators/reviews/moderation.validator");
const reviewModel = require("../../models/reviews/review.model");

async function moderateReview(command) {
  const input = validator.moderateReview(command);
  const review = await reviewModel.updateReviewStatus(input);
  if (!review) throw new AppError(404, "REVIEW_NOT_FOUND", "Không tìm thấy đánh giá.");
  return review;
}
module.exports = { moderateReview };
