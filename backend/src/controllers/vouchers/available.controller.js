const service = require("../../services/vouchers/available.service");
const { createController } = require("../../utils/create-controller");
// Trả danh sách voucher khả dụng theo dữ liệu mà dịch vụ voucher tính cho yêu cầu hiện tại.
module.exports = {
  listAvailableVouchers: createController(service.listAvailableVouchers),
};
