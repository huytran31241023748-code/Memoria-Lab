const service = require("../../services/shipping/quote.service");
const { createController } = require("../../utils/create-controller");
// POST /api/shipping/quote: phí giao hàng THAM KHẢO cho checkout, tính từ bảng shipping_rates theo tỉnh/thành.
// Không nhận số tiền từ trình duyệt nên không kết luận đơn được miễn phí; phí chính thức chốt khi tạo đơn.
module.exports = {
  quoteShipping: createController(service.quoteShipping),
};
