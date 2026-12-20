// Kiểm tra khoảng ngày Dashboard theo lịch Việt Nam rồi đổi thành khoảng UTC có cận cuối loại trừ.
const { AppError } = require("../../utils/app-error");
const { requireUser } = require("../cart/items.validator");

const DAY_MS = 24 * 60 * 60 * 1000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 366;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function invalidFilter() {
  return new AppError(400, "ADMIN_DASHBOARD_FILTER_INVALID", "Khoảng ngày Dashboard không hợp lệ.");
}

function parseLocalDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value) || value < "1900-01-01" || value >= "9999-12-31") {
    throw invalidFilter();
  }
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw invalidFilter();
  }
  return timestamp;
}

function calculateDashboard(input) {
  requireUser(input);
  if (input.user.role !== "admin") {
    throw new AppError(403, "FORBIDDEN", "Chỉ Admin được xem Dashboard.");
  }

  const query = input.query;
  if (!query || typeof query !== "object" || Array.isArray(query)
    || Object.keys(query).some((key) => !["from", "to"].includes(key))) {
    throw invalidFilter();
  }

  const fromLocal = parseLocalDate(query.from);
  const toLocal = parseLocalDate(query.to);
  const inclusiveDays = Math.floor((toLocal - fromLocal) / DAY_MS) + 1;
  if (toLocal < fromLocal || inclusiveDays > MAX_RANGE_DAYS) {
    throw invalidFilter();
  }

  // Ngày cuối được cộng một ngày trước khi trừ UTC+7, để truy vấn dùng [fromUtc, toUtc).
  return {
    from: query.from,
    to: query.to,
    fromUtc: new Date(fromLocal - VIETNAM_OFFSET_MS),
    toUtc: new Date(toLocal + DAY_MS - VIETNAM_OFFSET_MS),
    timeZone: "Asia/Ho_Chi_Minh",
  };
}

module.exports = { calculateDashboard, MAX_RANGE_DAYS };
