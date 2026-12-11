const { AppError } = require("../../utils/app-error");

const MAX_SQL_INT = 2147483647;
const MAX_COMMENT_LENGTH = 2000;

function positiveInt(value, code, message) {
  const number = typeof value === "string" && /^\d+$/.test(value.trim())
    ? Number(value.trim()) : value;
  if (!Number.isSafeInteger(number) || number < 1 || number > MAX_SQL_INT) {
    throw new AppError(400, code, message);
  }
  return number;
}

function submitReview(input = {}) {
  const userId = input.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  const productId = positiveInt(input.params?.productId, "REVIEW_PRODUCT_INVALID", "Mã sản phẩm không hợp lệ.");
  const body = input.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "REVIEW_INPUT_INVALID", "Thiếu nội dung đánh giá.");
  }
  const orderItemId = positiveInt(body.order_item_id, "REVIEW_ORDER_ITEM_INVALID", "Dòng đơn hàng không hợp lệ.");
  const rating = typeof body.rating === "string" && /^\d+$/.test(body.rating.trim())
    ? Number(body.rating.trim()) : body.rating;
  if (!Number.isSafeInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError(400, "REVIEW_RATING_INVALID", "Điểm đánh giá phải từ 1 đến 5 sao.");
  }
  if (typeof body.comment !== "string") {
    throw new AppError(400, "REVIEW_COMMENT_INVALID", "Nội dung đánh giá không hợp lệ.");
  }
  const comment = body.comment.normalize("NFC").trim();
  if (!comment || [...comment].length > MAX_COMMENT_LENGTH) {
    throw new AppError(400, "REVIEW_COMMENT_INVALID", `Nội dung đánh giá phải có 1–${MAX_COMMENT_LENGTH} ký tự.`);
  }
  return { userId, productId, orderItemId, rating, comment };
}

module.exports = { submitReview, MAX_COMMENT_LENGTH };
