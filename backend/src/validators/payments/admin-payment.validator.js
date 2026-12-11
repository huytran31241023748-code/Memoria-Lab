const { AppError } = require("../../utils/app-error");
// Vũ Huy: kiểm tra bộ lọc màn Admin Thanh toán (chỉ đọc).

const PAYMENT_STATUSES = ["unpaid", "paid", "needs_review", "refund_requested", "refunded"];
const ATTEMPT_STATUSES = ["pending", "succeeded", "failed", "cancelled", "expired", "needs_review"];
const PAGE_SIZE = 20;

function invalid(message) {
  return new AppError(400, "ADMIN_PAYMENT_FILTER_INVALID", message);
}

function oneOf(value, allowed, field) {
  if (value === undefined || value === "") return null;
  if (typeof value !== "string" || !allowed.includes(value)) throw invalid(`Bộ lọc ${field} không hợp lệ.`);
  return value;
}

function page(value) {
  if (value === undefined || value === "") return 1;
  const n = typeof value === "string" && /^\d{1,6}$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(n) || n < 1) throw invalid("Số trang không hợp lệ.");
  return n;
}

function search(value) {
  if (value === undefined || value === "") return null;
  if (typeof value !== "string" || value.trim().length > 64) throw invalid("Từ khóa tìm kiếm tối đa 64 ký tự.");
  // Chỉ nhận ký tự có trong mã đơn, mã giao dịch hoặc số điện thoại.
  const term = value.trim();
  if (!/^[A-Za-z0-9-]+$/.test(term)) throw invalid("Từ khóa chỉ gồm chữ, số và dấu gạch ngang.");
  return term;
}

// GET /api/payments/admin?payment_status=&attempt_status=&search=&page=
function listAdminPayments(input) {
  const query = input?.query || {};
  return {
    paymentStatus: oneOf(query.payment_status, PAYMENT_STATUSES, "payment_status"),
    attemptStatus: oneOf(query.attempt_status, ATTEMPT_STATUSES, "attempt_status"),
    search: search(query.search),
    page: page(query.page),
    pageSize: PAGE_SIZE,
  };
}

// GET /api/payments/admin/:orderId
function getAdminPaymentDetail(input) {
  const raw = input?.params?.orderId;
  const id = typeof raw === "string" && /^\d{1,10}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError(400, "ORDER_ID_INVALID", "Mã đơn không hợp lệ.");
  return { orderId: id };
}

module.exports = { listAdminPayments, getAdminPaymentDetail, PAYMENT_STATUSES, ATTEMPT_STATUSES, PAGE_SIZE };
