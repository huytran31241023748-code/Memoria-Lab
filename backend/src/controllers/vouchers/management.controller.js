// Nối thao tác tạo/sửa voucher với service, không xử lý quy tắc giảm giá tại lớp HTTP.
const service = require("../../services/vouchers/management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createVoucher: createController(service.createVoucher),
  updateVoucher: createController(service.updateVoucher),
};
