const { AppError } = require("../../utils/app-error");
const rateModel = require("../../models/shipping/rate.model");
const validator = require("../../validators/shipping/quote.validator");
// Vũ Huy: phí giao hàng theo vùng và phiên bản biểu phí.
// Quy tắc: phí tính một lần mỗi đơn, không nhân theo số lượng; không tự cộng phụ phí;
// đạt ngưỡng miễn phí (xét trên số tiền sau voucher do backend tính) thì phí = 0.

function toMoney(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : NaN;
}

// Tra vùng + biểu phí đang hiệu lực. Ném lỗi rõ ràng khi không tính được.
async function resolveRate(provinceCode, transaction, now) {
  const province = await rateModel.findProvinceZone({ provinceCode }, transaction);
  if (!province) {
    throw new AppError(400, "SHIPPING_PROVINCE_UNKNOWN", "Chưa hỗ trợ giao tới khu vực này (mã tỉnh/thành không có trong danh mục).");
  }
  const rate = await rateModel.findApplicableRate({ zoneCode: province.zone_code, at: now }, transaction);
  if (!rate) {
    throw new AppError(503, "SHIPPING_RATE_UNAVAILABLE", "Không tính được phí giao hàng: chưa có biểu phí hiệu lực cho khu vực này.");
  }
  const fee = toMoney(rate.fee);
  const freeThreshold = toMoney(rate.free_threshold);
  if (Number.isNaN(fee) || fee === null || Number.isNaN(freeThreshold)) {
    throw new AppError(503, "SHIPPING_RATE_INVALID", "Không tính được phí giao hàng: biểu phí không hợp lệ.");
  }
  return { province, rate, fee, freeThreshold };
}

// API HTTP POST /api/shipping/quote — dùng để hiển thị phí ở checkout.
// Không nhận số tiền sau voucher từ trình duyệt, nên KHÔNG xét miễn phí ở đây;
// phí cuối cùng được chốt khi tạo đơn qua quoteShippingForOrder.
async function quoteShipping(command) {
  const { provinceCode } = validator.quoteShipping(command);
  const { province, rate, fee, freeThreshold } = await resolveRate(provinceCode, undefined, new Date());
  return {
    province_code: province.province_code,
    province_name: province.province_name,
    zone_code: province.zone_code,
    zone_name: province.zone_name,
    rate_version: rate.rate_version,
    rate_approval_status: rate.approval_status,
    fee,
    free_shipping: {
      evaluated: false,
      threshold: freeThreshold,
      reason: "Miễn phí giao hàng chỉ được xét khi tạo đơn, dựa trên số tiền sau voucher do hệ thống tính.",
    },
  };
}

// Hàm cho transaction tạo đơn của Quyên (bước 5). Chạy trên transaction được truyền vào,
// không commit/rollback. amountAfterDiscount = subtotal − discount_total do backend tính.
async function quoteShippingForOrder(transaction, input) {
  const { provinceCode, amountAfterDiscount } = validator.quoteShippingForOrder(input);
  const { province, rate, fee, freeThreshold } = await resolveRate(provinceCode, transaction, new Date());
  // Quyên (theo rà soát PR #32 của Huy): đơn chỉ dùng biểu phí đã duyệt và đang hiệu lực.
  // Bản draft vẫn hiển thị được ở xem phí (quoteShipping) nhưng không được dùng để tạo đơn.
  if (rate.approval_status !== "approved") {
    throw new AppError(409, "SHIPPING_RATE_NOT_APPROVED", "Biểu phí giao hàng chưa được duyệt nên chưa thể đặt hàng. Vui lòng thử lại sau.");
  }
  const freeShippingApplied = freeThreshold !== null && amountAfterDiscount >= freeThreshold;
  return {
    shippingZone: province.zone_code,
    rateVersion: rate.rate_version,
    rateApprovalStatus: rate.approval_status,
    baseFee: fee,
    freeThreshold,
    freeShippingApplied,
    shippingFee: freeShippingApplied ? 0 : fee,
  };
}

module.exports = { quoteShipping, quoteShippingForOrder };
