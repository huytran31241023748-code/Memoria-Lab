const { AppError } = require("../../utils/app-error");
const { SHIPMENT_STATUSES } = require("./tracking.validator");
// Vũ Huy: kiểm tra bộ lọc màn Admin Vận chuyển.

const PAGE_SIZE = 20;

function invalid(message) {
  return new AppError(400, "ADMIN_SHIPMENT_FILTER_INVALID", message);
}

// GET /api/shipping/admin?status=&search=&page=
function listAdminShipments(input) {
  const query = input?.query || {};
  let status = null;
  if (query.status !== undefined && query.status !== "") {
    if (typeof query.status !== "string" || !SHIPMENT_STATUSES.includes(query.status)) throw invalid("Bộ lọc trạng thái không hợp lệ.");
    status = query.status;
  }
  let search = null;
  if (query.search !== undefined && query.search !== "") {
    if (typeof query.search !== "string" || query.search.trim().length > 64 || !/^[A-Za-z0-9._-]+$/.test(query.search.trim())) {
      throw invalid("Từ khóa chỉ gồm chữ, số và . _ - (tối đa 64 ký tự).");
    }
    search = query.search.trim();
  }
  let page = 1;
  if (query.page !== undefined && query.page !== "") {
    page = typeof query.page === "string" && /^\d{1,6}$/.test(query.page) ? Number(query.page) : NaN;
    if (!Number.isSafeInteger(page) || page < 1) throw invalid("Số trang không hợp lệ.");
  }
  return { status, search, page, pageSize: PAGE_SIZE };
}

module.exports = { listAdminShipments, PAGE_SIZE };
