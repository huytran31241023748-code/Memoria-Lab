const { extractVnpayParams } = require("./vnpay-return.validator");
// Vũ Huy: IPN dùng cùng bộ tham số với Return URL (theo tài liệu VNPay).
// Không ném lỗi: service IPN phải trả RspCode cho VNPay ngay cả khi dữ liệu thiếu.
function processVnpayIpn(input) {
  return extractVnpayParams(input?.query);
}

module.exports = { processVnpayIpn };
