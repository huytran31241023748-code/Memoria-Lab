const service = require("../../services/reviews/submission.service");
// Bộ điều khiển dùng chung lấy dữ liệu từ yêu cầu và đóng gói kết quả thành phản hồi JSON.
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Chuyển dữ liệu từ phiên và dòng đơn đến bước kiểm tra quyền đánh giá trước khi lưu.
  submitReview: createController(service.submitReview),
};
