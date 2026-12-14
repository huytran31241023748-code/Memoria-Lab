const { AppError } = require("../../utils/app-error");
const db = require("../../models/payments/db-session.model");
const cartModel = require("../../models/cart/cart.model");
const rateModel = require("../../models/shipping/rate.model");
const shippingQuote = require("../shipping/quote.service");
const voucherEligibility = require("../vouchers/eligibility.service");
const { additionalCopyUnitPrice } = require("../products/price.service");
const lineCheck = require("../cart/line-check.service");
const validator = require("../../validators/orders/pricing.validator");
// Quyên: công thức tiền duy nhất tại server (đặc tả GĐ1 mục 3; docs/api/README.md bước 1–6).
// Giỏ hàng, xem trước tổng tiền và tạo đơn cùng dùng các hàm ở đây để không có hai công thức khác nhau.
// Thứ tự: đơn giá + phụ thu → thành tiền dòng → tiền hàng → giảm voucher (Cường) → phí giao (Vũ Huy) → tổng.

const COMBO_PRODUCT_ID = 8;
const QR_PRODUCT_ID = 7;

function toVnd(value, label) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new AppError(500, "PRICE_DATA_INVALID", `Dữ liệu giá không hợp lệ: ${label}.`);
  }
  return number;
}

// Giá bản đầu và bản in thêm được tính riêng. Phụ thu phụ kiện vẫn tính trên mỗi bản.
function calculateLineAmounts({ productId, basePrice, surcharges = [], quantity }) {
  const unitPrice = toVnd(basePrice, "đơn giá");
  const surchargePerUnit = surcharges.reduce((sum, value) => sum + toVnd(value, "phụ thu"), 0);
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new AppError(500, "PRICE_DATA_INVALID", "Dữ liệu giá không hợp lệ: số lượng.");
  }
  const copyPrice = additionalCopyUnitPrice(productId);
  const lineTotal = unitPrice + (copyPrice ?? unitPrice) * (quantity - 1) + surchargePerUnit * quantity;
  if (!Number.isSafeInteger(lineTotal)) {
    throw new AppError(400, "CART_QUANTITY_TOO_LARGE", "Số lượng quá lớn.");
  }
  return { unitPrice, surchargePerUnit, additionalCopyUnitPrice: copyPrice, quantity, lineTotal };
}

function parseOptions(optionsJson) {
  try {
    const value = JSON.parse(optionsJson || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function unavailable(productName, reason) {
  return new AppError(409, "ORDER_ITEM_UNAVAILABLE", `${productName}: ${reason} Vui lòng cập nhật giỏ hàng.`);
}

// Lỗi của một dòng được chọn: trả kèm cart_item_id để giao diện chỉ đúng dòng cần sửa (QUY TẮC 9.1).
function lineError(row, error) {
  error.publicDetails = { ...(error.publicDetails || {}), cart_item_id: row.cart_item_id };
  return error;
}

// Kiểm tra lại từng dòng giỏ được chọn lúc đặt và tính tiền theo giá hiện hành. Trả các dòng đã sẵn sàng ghi vào đơn.
// Chỉ các dòng trong cartItemIds được xét; dòng không chọn không ảnh hưởng (kể cả đang thiếu ảnh).
async function priceCartLines(userId, transaction, { lock, cartItemIds }) {
  const allRows = await cartModel.findOwnedCart({ userId, lock }, transaction);
  if (allRows.length === 0) throw new AppError(400, "CART_EMPTY", "Giỏ hàng đang trống.");
  const selected = new Set(cartItemIds);
  const rows = allRows.filter((row) => selected.has(row.cart_item_id));
  if (rows.length !== selected.size) {
    // Dòng đã bị xóa/đặt ở tab khác hoặc không thuộc khách: báo để khách tải lại giỏ, không tạo đơn thiếu.
    throw new AppError(409, "CART_SELECTION_CHANGED", "Giỏ hàng vừa thay đổi. Vui lòng tải lại giỏ và chọn lại sản phẩm.");
  }
  const componentRows = await cartModel.findOwnedCartComponents({ userId }, transaction);
  const optionRows = await cartModel.findOptionsForCart({ userId }, transaction);

  const lines = [];
  for (const row of rows) {
    if (!row.product_active) throw lineError(row, unavailable(row.product_name, "sản phẩm đã ngừng bán."));
    const chosen = parseOptions(row.options_json);
    const productOptions = optionRows.filter((option) => option.product_id === row.product_id);
    try {
      lineCheck.checkOptions(chosen, productOptions);
    } catch {
      throw lineError(row, unavailable(row.product_name, "lựa chọn không còn áp dụng."));
    }
    const options = Object.entries(chosen).map(([optionCode, valueCode]) => {
      const value = productOptions.find((option) => option.option_code === optionCode && option.value_code === valueCode);
      return {
        option_code: optionCode,
        option_label: value.option_label,
        value_code: valueCode,
        value_label: value.value_label,
        surcharge: toVnd(value.surcharge, "phụ thu"),
      };
    });

    const components = componentRows
      .filter((item) => item.cart_item_id === row.cart_item_id)
      .map((item) => ({ componentNo: item.component_no, designId: item.design_id, versionId: item.version_id }));
    // Dòng chưa có ảnh/còn thiếu ảnh/chưa hoàn thiện không được đặt (QUY TẮC 8.2). Backend kiểm tra lại,
    // không chỉ dựa vào việc giao diện khóa ô chọn.
    try {
      if (row.product_id === COMBO_PRODUCT_ID) {
        if (!row.combo_group_id || components.length !== 2) {
          throw new AppError(409, "CART_DESIGN_NOT_READY", `${row.product_name}: combo chưa đủ 2 thiết kế. Vui lòng bổ sung ảnh.`);
        }
        await lineCheck.requireComboComponents({
          userId, productId: row.product_id, comboGroupId: row.combo_group_id, components,
        }, transaction);
      } else {
        if (!row.design_id) {
          throw new AppError(409, "CART_DESIGN_NOT_READY", `${row.product_name}: chưa có ảnh. Vui lòng thêm ảnh và hoàn thiện thiết kế.`);
        }
        await lineCheck.requireReadyDesign({
          userId, productId: row.product_id, designId: row.design_id, versionId: row.version_id, comboGroupId: null,
        }, transaction);
      }
      // SP7: trang kỷ niệm không bắt buộc ở giỏ (QR cấp khi tạo đơn). Nếu dòng đã gắn thì vẫn kiểm tra đúng chủ.
      if (row.product_id === QR_PRODUCT_ID && row.memory_id) {
        await lineCheck.requireUsableMemory({ userId, memoryId: row.memory_id, designId: row.design_id }, transaction);
      }
    } catch (error) {
      throw lineError(row, error);
    }

    const amounts = calculateLineAmounts({
      productId: row.product_id,
      basePrice: row.sale_price ?? row.base_price,
      surcharges: options.map((option) => option.surcharge),
      quantity: row.quantity,
    });
    lines.push({
      cartItemId: row.cart_item_id,
      productId: row.product_id,
      productName: row.product_name,
      specsJson: row.specs_json || "{}",
      options,
      designId: row.design_id,
      versionId: row.version_id,
      comboGroupId: row.combo_group_id,
      memoryId: row.memory_id,
      personalNote: row.personal_note || "",
      components,
      ...(row.campaign_id != null ? { promotionId: row.campaign_id, originalUnitPrice: toVnd(row.base_price, "giá gốc") } : {}),
      ...amounts,
    });
  }
  return lines;
}

// Tính toàn bộ số tiền của đơn trong transaction đang mở. lock = true khi tạo đơn thật.
async function prepareOrder(transaction, { userId, provinceCode, voucherCode, cartItemIds, lock = false }) {
  const lines = await priceCartLines(userId, transaction, { lock, cartItemIds });
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

  let voucher = null;
  let discountTotal = 0;
  if (voucherCode) {
    // Cường: chỉ đọc, kiểm tra điều kiện và trả số giảm. Không đạt thì ném lỗi có mã (VOUCHER_...).
    voucher = await voucherEligibility.evaluateVoucher(transaction, {
      voucherCode,
      userId,
      subtotal,
      items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity, lineTotal: line.lineTotal,
        ...(line.promotionId != null ? { promotionId: line.promotionId } : {}) })),
    });
    discountTotal = Number(voucher?.discountTotal);
    if (!voucher?.voucherId || !Number.isSafeInteger(discountTotal) || discountTotal < 0 || discountTotal > subtotal) {
      throw new AppError(500, "VOUCHER_RESULT_INVALID", "Không tính được giảm giá của mã này.");
    }
  }

  const province = await rateModel.findProvinceZone({ provinceCode }, transaction);
  if (!province) {
    throw new AppError(400, "SHIPPING_PROVINCE_UNKNOWN", "Chưa hỗ trợ giao tới khu vực này (mã tỉnh/thành không có trong danh mục).");
  }
  // Vũ Huy: phí theo vùng, miễn phí khi tiền hàng sau giảm đạt ngưỡng.
  const shipping = await shippingQuote.quoteShippingForOrder(transaction, {
    provinceCode,
    amountAfterDiscount: subtotal - discountTotal,
  });
  const grandTotal = subtotal - discountTotal + shipping.shippingFee;
  return { lines, subtotal, voucher, discountTotal, province, shipping, grandTotal };
}

function totalsView(prepared) {
  return {
    subtotal: prepared.subtotal,
    voucher_code: prepared.voucher?.voucherCode ?? null,
    discount_total: prepared.discountTotal,
    shipping_zone: prepared.shipping.shippingZone,
    rate_version: prepared.shipping.rateVersion,
    rate_approval_status: prepared.shipping.rateApprovalStatus,
    free_shipping_applied: prepared.shipping.freeShippingApplied,
    shipping_fee: prepared.shipping.shippingFee,
    grand_total: prepared.grandTotal,
    currency: "VND",
  };
}

// Xem trước tổng tiền trước khi bấm đặt hàng (chưa có route; đề xuất POST /api/orders/quote).
// Trang thanh toán gửi lại grand_total này làm expected_total khi tạo đơn.
async function calculateOrderTotal(command) {
  const input = validator.calculateOrderTotal(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const prepared = await prepareOrder(transaction, { ...input, lock: false });
    return {
      ...totalsView(prepared),
      items: prepared.lines.map((line) => ({
        cart_item_id: line.cartItemId,
        product_name: line.productName,
        quantity: line.quantity,
        unit_price: line.unitPrice,
        ...(line.additionalCopyUnitPrice === null ? {} : { additional_copy_unit_price: line.additionalCopyUnitPrice }),
        ...(line.promotionId != null ? { original_unit_price: line.originalUnitPrice, promotion_id: line.promotionId } : {}),
        surcharge_per_unit: line.surchargePerUnit,
        line_total: line.lineTotal,
      })),
    };
  });
}

module.exports = { calculateOrderTotal, calculateLineAmounts, prepareOrder, totalsView };
