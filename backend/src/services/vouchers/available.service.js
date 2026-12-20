// Danh sách mã giảm giá cho "ví mã" ở giỏ hàng (chỉ đọc): mã đang dùng được, mã đã hết lượt, mã vừa hết hạn.
// Không tính số tiền giảm ở đây: giỏ gọi POST /api/cart/voucher-preview (hàm evaluateVoucher)
// cho từng mã nên số tiền giảm luôn trùng với lúc tạo đơn.
const { AppError } = require("../../utils/app-error");
const model = require("../../models/vouchers/available.model");

const MAX_VOUCHERS = 20;

function requireCustomerId(command) {
  const userId = command?.user?.id;
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  return userId;
}

const remaining = (limit, used) => (limit == null ? null : Math.max(0, Number(limit) - Number(used)));
const iso = (value) => (value instanceof Date ? value.toISOString() : new Date(value).toISOString());

function toView(row) {
  const productIds = String(row.product_ids || "").split(",").map(Number).filter((id) => Number.isSafeInteger(id) && id > 0);
  return {
    code: row.code,
    type: row.type,
    value: Number(row.value),
    min_order: Number(row.min_order),
    max_discount: row.max_discount == null ? null : Number(row.max_discount),
    scope: row.scope,
    product_ids: row.scope === "product" ? productIds : [],
    starts_at: iso(row.start_at),
    ends_at: iso(row.end_at),
    remaining_uses: remaining(row.usage_limit, row.total_used),
    remaining_for_you: remaining(row.per_user_limit, row.user_used),
    used_percent: row.usage_limit == null ? null : Math.min(100, Math.round((Number(row.total_used) / Number(row.usage_limit)) * 100)),
    state: stateOf(row),
  };
}

// available: dùng được; expired: đã hết hạn; used_up: hết lượt chung; used_by_you: khách đã dùng hết lượt của mình.
function stateOf(row) {
  if (Number(row.expired) === 1) return "expired";
  if (remaining(row.usage_limit, row.total_used) === 0) return "used_up";
  if (remaining(row.per_user_limit, row.user_used) === 0) return "used_by_you";
  return "available";
}

async function listAvailableVouchers(command) {
  const userId = requireCustomerId(command);
  const rows = await model.findAvailableVouchers(userId, command?.transaction);
  // Mã dùng được lên trước; mã hết lượt / hết hạn vẫn trả về để giỏ hiện mờ kèm lý do.
  const views = rows.map(toView);
  const vouchers = [...views.filter((v) => v.state === "available"), ...views.filter((v) => v.state !== "available")]
    .slice(0, MAX_VOUCHERS);
  return { vouchers };
}

module.exports = { listAvailableVouchers, toView };
