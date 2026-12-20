const { AppError } = require("../../utils/app-error");
const validator = require("../../validators/reviews/submission.validator");
const reviewModel = require("../../models/reviews/review.model");

async function submitReview(command) {
  // Chuẩn hóa mã dòng đơn, số sao, nhận xét và danh sách ảnh trước khi lưu.
  const input = validator.submitReview(command);
  try {
    return await reviewModel.saveReview(input);
  } catch (error) {
    // Cả lỗi trùng khóa SQL và lỗi trùng từ lớp dữ liệu đều trả về cùng mã 409.
    if (error?.number === 2601 || error?.number === 2627 || error?.code === "DUPLICATE_REVIEW") {
      throw new AppError(409, "REVIEW_ALREADY_EXISTS", "Bạn đã đánh giá dòng đơn hàng này.");
    }
    throw error;
  }
}
module.exports = { submitReview };
