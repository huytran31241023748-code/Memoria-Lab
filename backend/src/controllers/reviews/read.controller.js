const service = require("../../services/reviews/read.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Trang sản phẩm chỉ lấy các đánh giá được phép công khai.
  listReviews: createController(service.listReviews),
  // Lịch sử đơn hàng cho phép chủ đơn xem lại đánh giá của chính mình.
  listOwnOrderReviews: createController(service.listOwnOrderReviews),
};
