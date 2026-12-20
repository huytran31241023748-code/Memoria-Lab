// Tính voucher trên phần tiền hàng đủ điều kiện, kiểm tra thời hạn và các lượt đã giữ hoặc đã dùng.
const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");

function assertVoucherAvailable(voucher) {
  if (!voucher) {
    throw new AppError(400, "VOUCHER_NOT_FOUND", "Không tìm thấy mã voucher.");
  }

  if (voucher.status !== "active") {
    throw new AppError(400, "VOUCHER_INACTIVE", "Voucher đang tạm dừng.");
  }

  if (voucher.not_started === 1) {
    throw new AppError(400, "VOUCHER_NOT_STARTED", "Voucher chưa đến thời gian áp dụng.");
  }

  if (voucher.expired === 1) {
    throw new AppError(400, "VOUCHER_EXPIRED", "Voucher đã hết hạn.");
  }
}

// Tính cả lượt reserved và consumed để nhiều đơn chờ thanh toán không vượt giới hạn voucher.
async function assertVoucherUsageAvailable(transaction, voucher, userId) {
  const request = new database.sql.Request(transaction);
  request.input("voucher_id", database.sql.Int, voucher.voucher_id);
  request.input("user_id", database.sql.Int, userId);

  const { recordset: [usage] } = await request.query(`
    SELECT COUNT_BIG(*) AS total_used,
           COUNT_BIG(CASE WHEN user_id = @user_id THEN 1 END) AS user_used
    FROM dbo.voucher_redemptions
    WHERE voucher_id = @voucher_id
      AND state IN ('reserved', 'consumed');
  `);

  if (voucher.usage_limit !== null && Number(usage.total_used) >= voucher.usage_limit) {
    throw new AppError(400, "VOUCHER_LIMIT_REACHED", "Voucher đã hết lượt sử dụng.");
  }

  if (voucher.per_user_limit !== null && Number(usage.user_used) >= voucher.per_user_limit) {
    throw new AppError(400, "VOUCHER_ALREADY_USED", "Tài khoản đã dùng hết lượt voucher này.");
  }
}

async function getEligibleSubtotal(transaction, voucher, items, subtotal) {
  if (voucher.scope === "all") {
    return subtotal;
  }

  const request = new database.sql.Request(transaction);
  request.input("voucher_id", database.sql.Int, voucher.voucher_id);

  const { recordset } = await request.query(`
    SELECT product_id
    FROM dbo.voucher_products
    WHERE voucher_id = @voucher_id;
  `);

  const productIds = new Set(recordset.map((row) => row.product_id));
  const eligibleSubtotal = items
    .filter((item) => productIds.has(item.productId))
    .reduce((sum, item) => sum + item.lineTotal, 0);

  if (eligibleSubtotal <= 0) {
    throw new AppError(
      400,
      "VOUCHER_SCOPE_NOT_MET",
      "Giỏ hàng không có sản phẩm đủ điều kiện dùng voucher."
    );
  }

  return eligibleSubtotal;
}

// Loại dòng đang giảm giá trực tiếp khỏi cả tiền xét mức tối thiểu và tiền tính voucher.
function voucherBasket(items, subtotal) {
  if (!items.some((item) => item.promotionId != null)) return { items, subtotal };
  const regular = items.filter((item) => item.promotionId == null);
  return { items: regular, subtotal: regular.reduce((sum, item) => sum + item.lineTotal, 0) };
}

async function evaluateVoucher(transaction, { voucherCode, userId, items = [], subtotal }) {
  const code = typeof voucherCode === "string" ? voucherCode.trim() : "";

  if (!code || code.length > 64) {
    throw new AppError(400, "VOUCHER_NOT_FOUND", "Không tìm thấy mã voucher.");
  }

  const request = new database.sql.Request(transaction);
  request.input("code", database.sql.VarChar(64), code);

  const { recordset: [voucher] } = await request.query(`
    DECLARE @now DATETIME2 = SYSUTCDATETIME();

    SELECT voucher_id, code, status, type, value, scope, min_order, max_discount,
           usage_limit, per_user_limit,
           CASE WHEN @now < start_at THEN 1 ELSE 0 END AS not_started,
           CASE WHEN @now >= end_at THEN 1 ELSE 0 END AS expired
    FROM dbo.vouchers
    WHERE code = @code;
  `);

  assertVoucherAvailable(voucher);

  const basket = voucherBasket(items, subtotal);
  if (items.length && !basket.items.length) {
    throw new AppError(400, "VOUCHER_PROMOTION_EXCLUDED", "Voucher chỉ áp dụng cho sản phẩm chưa giảm giá.");
  }
  if (basket.subtotal < voucher.min_order) {
    throw new AppError(
      400,
      "VOUCHER_MIN_ORDER_NOT_MET",
      "Tiền hàng chưa đạt mức tối thiểu để dùng voucher."
    );
  }

  const eligibleSubtotal = await getEligibleSubtotal(transaction, voucher, basket.items, basket.subtotal);
  await assertVoucherUsageAvailable(transaction, voucher, userId);

  let discount = voucher.value;

  if (voucher.type === "percent") {
    // Đổi phần trăm sang phần vạn rồi chia nguyên; tiền giảm không vượt trần hoặc tiền hàng đủ điều kiện.
    const basisPoints = BigInt(Math.round(voucher.value * 100));
    discount = Number((BigInt(eligibleSubtotal) * basisPoints) / 10000n);
  }

  return {
    voucherId: voucher.voucher_id,
    voucherCode: voucher.code,
    type: voucher.type,
    value: voucher.value,
    discountTotal: Math.min(discount, voucher.max_discount ?? eligibleSubtotal, eligibleSubtotal)
  };
}

module.exports = {
  evaluateVoucher,
  voucherBasket,
  assertVoucherAvailable,
  assertVoucherUsageAvailable
};
