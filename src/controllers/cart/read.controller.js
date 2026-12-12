const service = require("../../services/cart/read.service");
const voucherPreview = require("../../services/cart/voucher-preview.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getCart: createController(service.getCart),
  previewCartVoucher: createController(voucherPreview.previewCartVoucher),
};
