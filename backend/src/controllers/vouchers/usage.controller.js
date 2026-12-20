// Nối thao tác giữ/hoàn lượt voucher; service thực hiện trong transaction do bên gọi cung cấp.
const service = require("../../services/vouchers/usage.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  reserveVoucherUsage: createController(service.reserveVoucherUsage),
  releaseVoucherUsage: createController(service.releaseVoucherUsage),
};
