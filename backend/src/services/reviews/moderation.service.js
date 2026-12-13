const { AppError } = require("../../utils/app-error");
const validator = require("../../validators/reviews/moderation.validator");
const reviewModel = require("../../models/reviews/review.model");

async function moderateReview(command) {
  const input = validator.moderateReview(command);
  const review = await reviewModel.updateReviewStatus(input);
  if (!review) throw new AppError(404, "REVIEW_NOT_FOUND", "Không tìm thấy đánh giá.");
  return review;
}
async function listAdminReviews(command) {
  const input = validator.listAdminReviews(command);
  const result = await reviewModel.findAdminReviews(input);
  return {
    product_id: input.productId,
    status: input.status,
    page: input.page,
    limit: input.limit,
    total: result.total,
    reviews: result.reviews,
  };
}
async function replyToReview(command) {
  const input = validator.replyToReview(command);
  const review = await reviewModel.updateReviewReply(input);
  if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Không tìm thấy đánh giá.');
  return review;
}
module.exports = { moderateReview, listAdminReviews, replyToReview };
