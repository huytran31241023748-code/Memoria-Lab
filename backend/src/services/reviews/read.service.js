const validator = require("../../validators/reviews/read.validator");
const reviewModel = require("../../models/reviews/review.model");

// Chỉ trả đánh giá visible; phân trang và tổng hợp chỉ tính các đánh giá đang hiển thị.
async function listReviews(command) {
  const input = validator.listReviews(command);
  const result = await reviewModel.findReviews(input);
  return {
    product_id: input.productId,
    average_rating: Number(result.summary?.average_rating || 0),
    review_count: Number(result.summary?.review_count || 0),
    page: input.page,
    limit: input.limit,
    total: Number(result.summary?.review_count || 0),
    reviews: result.reviews,
  };
}
async function listOwnOrderReviews(command) {
  const input = validator.listOwnOrderReviews(command);
  return { reviews: await reviewModel.findOwnOrderReviews(input) };
}
module.exports = { listReviews, listOwnOrderReviews };
