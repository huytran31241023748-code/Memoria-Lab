const service = require("../../services/reviews/moderation.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Thao tác kiểm duyệt thay đổi trạng thái hiển thị của một đánh giá.
  moderateReview: createController(service.moderateReview),
  // Danh sách quản trị có thể lọc cả những đánh giá đã ẩn khỏi cửa hàng.
  listAdminReviews: createController(service.listAdminReviews),
};
