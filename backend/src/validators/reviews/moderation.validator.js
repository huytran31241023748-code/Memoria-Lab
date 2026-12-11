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

module.exports = { moderateReview };
