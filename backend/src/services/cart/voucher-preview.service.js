// Quyên: xem trước mã giảm giá ngay trong giỏ (QUY TẮC 8.5 bổ sung 11/12).
// Đầu vào: voucher_code, cart_item_ids (các dòng đang chọn). Tiền hàng lấy từ giỏ trên server, không nhận số tiền từ trình duyệt.
// Dùng đúng hàm kiểm tra mã của Cường (vouchers/eligibility.service) nên công thức giảm giá trùng với lúc tạo đơn.
// Mã không hợp lệ trả valid=false kèm lý do (không ném lỗi) để giao diện hiển thị ngay dưới ô nhập.
const { AppError } = require("../../utils/app-error");
const db = require("../../models/payments/db-session.model");
const voucherEligibility = require("../vouchers/eligibility.service");
const { buildCartView } = require("./read.service");
const { requireUser } = require("../../validators/cart/items.validator");
const { voucherCode, cartItemIds, requireBody } = require("../../validators/orders/checkout.validator");

async function previewCartVoucher(command) {
  const userId = requireUser(command);
  const body = requireBody(command);
  const code = voucherCode(body);
  if (!code) throw new AppError(400, "VOUCHER_CODE_INVALID", "Vui lòng nhập mã giảm giá.");
  const ids = new Set(cartItemIds(body));
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const cart = await buildCartView(userId, transaction);
    const lines = cart.items.filter((item) => ids.has(item.cart_item_id) && item.checkout_eligible);
    if (!lines.length) {
      throw new AppError(400, "ORDER_NO_ITEMS_SELECTED", "Vui lòng chọn sản phẩm để áp dụng mã giảm giá.");
    }
    const subtotal = lines.reduce((sum, item) => sum + item.line_total, 0);
    const items = lines.map((item) => ({ productId: item.product_id, quantity: item.quantity,
      lineTotal: item.line_total, ...(item.promotion_id != null ? { promotionId: item.promotion_id } : {}) }));
    try {
      const voucher = await voucherEligibility.evaluateVoucher(transaction, {
        voucherCode: code,
        userId,
        subtotal,
        items,
      });
      const discount = Number(voucher.discountTotal) || 0;
      return { voucher_code: voucher.voucherCode, valid: true, subtotal, discount_total: discount, total_after_discount: subtotal - discount };
    } catch (error) {
      if (!String(error?.code || "").startsWith("VOUCHER_")) throw error;
      let missing = null;
      if (error.code === "VOUCHER_MIN_ORDER_NOT_MET") {
        const request = await db.createRequest(transaction);
        request.input("code", db.sql.VarChar(64), code);
        const { recordset: [row] } = await request.query("SELECT min_order FROM dbo.vouchers WHERE code = @code");
        if (row) missing = Math.max(0, Number(row.min_order) - voucherEligibility.voucherBasket(items, subtotal).subtotal);
      }
      return { voucher_code: code, valid: false, reason_code: error.code, message: error.message, missing_amount: missing, subtotal };
    }
  });
}

module.exports = { previewCartVoucher };
