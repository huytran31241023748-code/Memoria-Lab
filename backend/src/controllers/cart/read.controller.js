const service = require("../../services/cart/read.service");
const voucherPreview = require("../../services/cart/voucher-preview.service");
const { createController } = require("../../utils/create-controller");
// Tách luồng lấy thông tin giỏ hàng và xem trước kết quả áp dụng mã giảm giá qua hai service tương ứng.
module.exports = {
  getCart: createController(service.getCart),
  previewCartVoucher: createController(voucherPreview.previewCartVoucher),
};
