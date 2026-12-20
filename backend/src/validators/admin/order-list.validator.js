const { AppError } = require("../../utils/app-error");
const { requireUser } = require("../cart/items.validator");

const statuses = new Set(["awaiting_payment", "approved", "in_production", "handed_over", "completed", "cancelled"]);
const defaultPageSize = 20;

// Quy đổi đầu ngày theo giờ Việt Nam sang UTC. Mốc cuối là đầu ngày kế tiếp để lấy trọn ngày được chọn.
function boundary(value, nextDay = false) {
  if (!value && typeof value === "string") return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const day = Date.parse(value + "T00:00:00Z");
    if (Number.isFinite(day) && new Date(day).toISOString().startsWith(value) && value >= "1900-01-01" && value < "9999-12-31") {
      return new Date(day + (nextDay ? 17 : -7) * 3600000);
    }
  }
  throw new AppError(400, "ORDER_DATE_INVALID", "Ngày đặt không hợp lệ.");
}

// Kiểm tra quyền Admin và chuẩn hóa bộ lọc trước khi truy vấn danh sách đơn.
function listAdminOrders(input) {
  requireUser(input);
  if (input.user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Chỉ quản trị viên được xem danh sách đơn hàng.");
  const { status = "", q = "", page = "1", cancel_requested = "" } = input.query || {};
  const rawSize = input.query?.page_size;
  if (rawSize !== undefined && (typeof rawSize !== "string" || !/^(?:[1-9]|1[0-9]|20)$/.test(rawSize))) {
    throw new AppError(400, "ORDER_PAGE_INVALID", "Kích thước trang phải từ 1 đến 20.");
  }
  const pageSize = rawSize === undefined ? defaultPageSize : Number(rawSize);
  if (status !== "" && !statuses.has(status)) {
    throw new AppError(400, "ORDER_STATUS_INVALID", "Trạng thái đơn không hợp lệ.");
  }
  if (typeof q !== "string" || q.length > 100 || !["", "0", "1"].includes(cancel_requested)) {
    throw new AppError(400, "ORDER_FILTER_INVALID", "Bộ lọc đơn hàng không hợp lệ.");
  }
  if (typeof page !== "string" || !/^[1-9]\d*$/.test(page) || (Number(page) - 1) * pageSize > 2147483647) {
    throw new AppError(400, "ORDER_PAGE_INVALID", "Số trang không hợp lệ.");
  }
  const { from = "", to = "", payment = "" } = input.query || {};
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const start = boundary(from);
  const end = boundary(to, true);
  if (from > today || to > today || (start && end && start >= end)) {
    throw new AppError(400, "ORDER_DATE_INVALID", "Khoảng ngày đặt không hợp lệ hoặc vượt quá hôm nay.");
  }
  if (!["", "paid", "unpaid", "needs_review", "refund_requested", "refunded"].includes(payment)) {
    throw new AppError(400, "ORDER_FILTER_INVALID", "Bộ lọc đơn hàng không hợp lệ.");
  }
  return { start, end, payment: payment || null, status: status || null, keyword: q.normalize("NFC").trim() || null,
    cancelRequested: cancel_requested === "1", page: Number(page), pageSize };
}
module.exports = { listAdminOrders };
