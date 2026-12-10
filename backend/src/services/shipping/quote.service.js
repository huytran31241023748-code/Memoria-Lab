const { AppError } = require("../../utils/app-error");
const rateModel = require("../../models/shipping/rate.model");
const db = require("../../models/payments/db-session.model");
const validator = require("../../validators/shipping/quote.validator");
// Vũ Huy: phí giao hàng tự tính theo bảng phí của nhóm (không dùng API hãng vận chuyển).
// Tiền hàng sau voucher >= free_threshold thì phí = 0. Ngưỡng lấy theo dòng biểu phí của từng vùng.
// Mức phí và ngưỡng đọc từ bảng shipping_rates, không viết cứng trong code.
// Quy tắc: phí tính một lần mỗi đơn, không nhân theo số lượng; không cộng phụ phí (cột surcharge
// không được dùng); không nhận số tiền từ trình duyệt.

function toMoney(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : NaN;
}

function formatVnd(amount) {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}đ`;
}

function readRate(rate) {
  const fee = toMoney(rate.fee);
  const freeThreshold = toMoney(rate.free_threshold);
  if (Number.isNaN(fee) || fee === null || Number.isNaN(freeThreshold)) {
    throw new AppError(503, "SHIPPING_RATE_INVALID", "Không tính được phí giao hàng: biểu phí không hợp lệ.");
  }
  return { fee, freeThreshold };
}

async function findProvince(provinceCode, transaction) {
  const province = await rateModel.findProvinceZone({ provinceCode }, transaction);
  if (!province) {
    throw new AppError(400, "SHIPPING_PROVINCE_UNKNOWN", "Chưa hỗ trợ giao tới khu vực này (mã tỉnh/thành không có trong danh mục).");
  }
  return province;
}

function rateUnavailable() {
  return new AppError(503, "SHIPPING_RATE_UNAVAILABLE", "Không tính được phí giao hàng: chưa có biểu phí hiệu lực cho khu vực này.");
}

function freeShippingRule(freeThreshold) {
  if (freeThreshold === null) {
    return { threshold: null, basis: null, message: "Biểu phí hiện hành không áp dụng miễn phí giao hàng." };
  }
  return {
    threshold: freeThreshold,
    basis: "amount_after_discount",
    message: `Miễn phí giao hàng cho đơn từ ${formatVnd(freeThreshold)} (tính trên tiền hàng sau khi trừ voucher).`,
  };
}

// Câu nhắc cho checkout khi đã có số tiền sau voucher do backend tính.
function freeShippingProgressMessage(freeThreshold, amountToFreeShipping) {
  if (freeThreshold === null) return "Biểu phí hiện hành không áp dụng miễn phí giao hàng.";
  if (amountToFreeShipping === 0) return "Đơn hàng đã đủ điều kiện miễn phí giao hàng.";
  return `Mua thêm ${formatVnd(amountToFreeShipping)} để được miễn phí giao hàng.`;
}

// API HTTP POST /api/shipping/quote — báo phí tham khảo để hiển thị ở checkout.
// Không nhận số tiền sau voucher từ trình duyệt, nên KHÔNG kết luận đơn đã được miễn phí;
// phí chính thức được chốt khi tạo đơn qua quoteShippingForOrder (chỉ dùng biểu phí approved).
async function quoteShipping(command) {
  const { provinceCode } = validator.quoteShipping(command);
  const now = new Date();
  const province = await findProvince(provinceCode, undefined);
  const rate = await rateModel.findApplicableRate({ zoneCode: province.zone_code, at: now }, undefined);
  if (!rate) throw rateUnavailable();
  const { fee, freeThreshold } = readRate(rate);
  const isOfficial = rate.approval_status === "approved";

  const zoneRates = await rateModel.listApplicableRates({ at: now }, undefined);
  const zoneFees = zoneRates.map((row) => {
    const parsed = readRate(row);
    return {
      zone_code: row.zone_code,
      zone_name: row.zone_name,
      fee: parsed.fee,
      free_threshold: parsed.freeThreshold,
      rate_version: row.rate_version,
      rate_approval_status: row.approval_status,
    };
  });

  return {
    province_code: province.province_code,
    province_name: province.province_name,
    zone_code: province.zone_code,
    zone_name: province.zone_name,
    rate_version: rate.rate_version,
    rate_approval_status: rate.approval_status,
    rate_is_official: isOfficial,
    rate_notice: isOfficial
      ? null
      : "Biểu phí tham khảo, chưa được phê duyệt; chưa dùng để đặt hàng chính thức.",
    fee,
    free_shipping: {
      evaluated: false,
      ...freeShippingRule(freeThreshold),
      reason: "Miễn phí giao hàng chỉ được xét khi tạo đơn, dựa trên số tiền sau voucher do hệ thống tính.",
    },
    zone_fees: zoneFees,
  };
}

// Hàm cho transaction tạo đơn của Quyên (bước 5). Chạy trên transaction được truyền vào,
// không commit/rollback. amountAfterDiscount = subtotal − discount_total do backend tính.
// Chỉ dùng biểu phí `approved`: chưa có bản được duyệt thì báo lỗi, không âm thầm dùng bản nháp.
// Khách đổi địa chỉ, giỏ hoặc voucher thì gọi lại hàm này với dữ liệu mới (hàm không lưu trạng thái).
async function quoteShippingForOrder(transaction, input) {
  // Bắt buộc transaction đang mở của Quyên: không lấy request từ pool, không tự mở transaction.
  db.requireTransaction(transaction, "quoteShippingForOrder");
  const { provinceCode, amountAfterDiscount } = validator.quoteShippingForOrder(input);
  const now = new Date();
  const province = await findProvince(provinceCode, transaction);
  const rate = await rateModel.findApplicableRate({ zoneCode: province.zone_code, at: now, approvedOnly: true }, transaction);
  if (!rate) {
    const draft = await rateModel.findApplicableRate({ zoneCode: province.zone_code, at: now }, transaction);
    if (draft) {
      throw new AppError(
        409,
        "SHIPPING_RATE_NOT_APPROVED",
        "Chưa đặt hàng được: biểu phí giao hàng cho khu vực này chưa được phê duyệt.",
      );
    }
    throw rateUnavailable();
  }
  const { fee, freeThreshold } = readRate(rate);
  const freeShippingApplied = freeThreshold !== null && amountAfterDiscount >= freeThreshold;
  const amountToFreeShipping = freeThreshold === null ? null : Math.max(0, freeThreshold - amountAfterDiscount);
  return {
    shippingZone: province.zone_code,
    rateVersion: rate.rate_version,
    rateApprovalStatus: rate.approval_status,
    baseFee: fee,
    freeThreshold,
    amountAfterDiscount,
    amountToFreeShipping,
    freeShippingApplied,
    shippingFee: freeShippingApplied ? 0 : fee,
    freeShippingMessage: freeShippingProgressMessage(freeThreshold, amountToFreeShipping),
  };
}

module.exports = { quoteShipping, quoteShippingForOrder };
