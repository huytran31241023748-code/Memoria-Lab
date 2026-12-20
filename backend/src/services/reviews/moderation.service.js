const { AppError } = require("../../utils/app-error");
const validator = require("../../validators/reviews/moderation.validator");
const reviewModel = require("../../models/reviews/review.model");

// Báo không tìm thấy nếu đánh giá đã mất trước khi cập nhật trạng thái.
async function moderateReview(command) {
  const input = validator.moderateReview(command);
  const review = await reviewModel.updateReviewStatus(input);
  if (!review) throw new AppError(404, "REVIEW_NOT_FOUND", "Không tìm thấy đánh giá.");
  return review;
}
// Trả cả bộ lọc và tổng số kết quả để trang quản trị phân trang đúng.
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
// Kiểm tra nội dung và lưu phản hồi trên chính đánh giá được chọn.
async function replyToReview(command) {
  const input = validator.replyToReview(command);
  const review = await reviewModel.updateReviewReply(input);
  if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Không tìm thấy đánh giá.');
  return review;
}
module.exports = { moderateReview, listAdminReviews, replyToReview };
