const { AppError } = require("../../utils/app-error");

const MAX_SQL_INT = 2147483647;
const MAX_PAGE_SIZE = 50;

// Chỉ nhận mã nguyên dương trong giới hạn mà cơ sở dữ liệu hỗ trợ.
function positiveInt(value, code, message) {
  const number = typeof value === "string" && /^\d+$/.test(value.trim())
    ? Number(value.trim()) : value;
  if (!Number.isSafeInteger(number) || number < 1 || number > MAX_SQL_INT) {
    throw new AppError(400, code, message);
  }
  return number;
}

// Kiểm tra mã sản phẩm công khai và tham số phân trang trước khi tính vị trí bắt đầu.
function listReviews(input = {}) {
  const productId = positiveInt(input.params?.productId, "REVIEW_PRODUCT_INVALID", "Mã sản phẩm không hợp lệ.");
  const rawPage = input.query?.page;
  const rawLimit = input.query?.limit;
  const page = rawPage === undefined || rawPage === "" ? 1
    : positiveInt(rawPage, "REVIEW_PAGE_INVALID", "Trang đánh giá không hợp lệ.");
  const limit = rawLimit === undefined || rawLimit === "" ? 10
    : positiveInt(rawLimit, "REVIEW_LIMIT_INVALID", "Số đánh giá mỗi trang không hợp lệ.");
  if (limit > MAX_PAGE_SIZE) {
    throw new AppError(400, "REVIEW_LIMIT_INVALID", `Mỗi trang tối đa ${MAX_PAGE_SIZE} đánh giá.`);
  }
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset) || offset > MAX_SQL_INT) {
    throw new AppError(400, "REVIEW_PAGE_INVALID", "Trang đánh giá vượt giới hạn.");
  }
  return { productId, page, limit, offset };
}

// Với lịch sử mua hàng, ghép mã đơn với danh tính lấy từ phiên.
function listOwnOrderReviews(input = {}) {
  const userId = input.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  const orderId = positiveInt(input.params?.orderId, 'REVIEW_ORDER_INVALID', 'Mã đơn không hợp lệ.');
  return { userId, orderId };
}

module.exports = { listReviews, listOwnOrderReviews, MAX_PAGE_SIZE };
