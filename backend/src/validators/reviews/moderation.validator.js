const { AppError } = require("../../utils/app-error");

function moderateReview(input = {}) {
  const rawId = input.params?.reviewId;
  const reviewId = typeof rawId === "string" && /^\d+$/.test(rawId.trim())
    ? Number(rawId.trim()) : rawId;
  if (!Number.isSafeInteger(reviewId) || reviewId < 1 || reviewId > 2147483647) {
    throw new AppError(400, "REVIEW_ID_INVALID", "Mã đánh giá không hợp lệ.");
  }
  const status = input.body?.status;
  if (!["visible", "hidden"].includes(status)) {
    throw new AppError(400, "REVIEW_STATUS_INVALID", "Trạng thái chỉ được là visible hoặc hidden.");
  }
  return { reviewId, status };
}


function listAdminReviews(input = {}) {
  const rawProductId = input.query?.product_id;
  const productId = rawProductId === undefined || rawProductId === ""
    ? null : (typeof rawProductId === "string" && /^\d+$/.test(rawProductId.trim())
      ? Number(rawProductId.trim()) : rawProductId);
  if (productId !== null && (!Number.isSafeInteger(productId) || productId < 1 || productId > 2147483647)) {
    throw new AppError(400, "REVIEW_PRODUCT_INVALID", "Mã sản phẩm không hợp lệ.");
  }
  const status = input.query?.status || null;
  if (status !== null && !["visible", "hidden"].includes(status)) {
    throw new AppError(400, "REVIEW_STATUS_INVALID", "Trạng thái chỉ được là visible hoặc hidden.");
  }
  const rawPage = input.query?.page;
  const rawLimit = input.query?.limit;
  const page = rawPage === undefined || rawPage === "" ? 1
    : (typeof rawPage === "string" && /^\d+$/.test(rawPage.trim()) ? Number(rawPage.trim()) : rawPage);
  const limit = rawLimit === undefined || rawLimit === "" ? 20
    : (typeof rawLimit === "string" && /^\d+$/.test(rawLimit.trim()) ? Number(rawLimit.trim()) : rawLimit);
  if (!Number.isSafeInteger(page) || page < 1 || page > 2147483647
    || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw new AppError(400, "REVIEW_PAGINATION_INVALID", "Thông tin phân trang đánh giá không hợp lệ.");
  }
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset) || offset > 2147483647) {
    throw new AppError(400, "REVIEW_PAGINATION_INVALID", "Trang đánh giá vượt giới hạn.");
  }
  return { productId, status, page, limit, offset };
}

function replyToReview(input = {}) {
  const rawId = input.params?.reviewId;
  const reviewId = typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) ? Number(rawId.trim()) : rawId;
  if (!Number.isSafeInteger(reviewId) || reviewId < 1 || reviewId > 2147483647) throw new AppError(400, 'REVIEW_ID_INVALID', 'Mã đánh giá không hợp lệ.');
  const reply = typeof input.body?.reply === 'string' ? input.body.reply.trim() : '';
  if (!reply || reply.length > 1000 || Object.keys(input.body || {}).some(key => key !== 'reply')) throw new AppError(400, 'REVIEW_REPLY_INVALID', 'Phản hồi phải có từ 1 đến 1000 ký tự.');
  return { reviewId, reply };
}
module.exports = { moderateReview, listAdminReviews, replyToReview };
