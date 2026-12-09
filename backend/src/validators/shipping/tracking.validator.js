const { AppError } = require("../../utils/app-error");
// Vũ Huy: kiểm tra đầu vào xem/cập nhật vận chuyển.

const STATUSES = ["not_ready", "ready_to_ship", "shipping", "delivered", "delivery_failed"];

function invalid(code, message) {
  return new AppError(400, code, message);
}

function orderId(value) {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(id) || id <= 0) throw invalid("ORDER_ID_INVALID", "Mã đơn không hợp lệ.");
  return id;
}

function text(value, field, max, required = false) {
  if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
    if (required) throw invalid("SHIPMENT_INPUT_INVALID", `Thiếu ${field}.`);
    return null;
  }
  if (typeof value !== "string" || value.trim().length > max) {
    throw invalid("SHIPMENT_INPUT_INVALID", `Trường ${field} không hợp lệ (tối đa ${max} ký tự).`);
  }
  return value.trim();
}

// GET /api/shipping/:orderId
function getShipment(input) {
  return { orderId: orderId(input?.params?.orderId) };
}

// Hàm cho transaction tạo đơn của Quyên.
function createShipment(input) {
  const actor = input?.actorUserId ?? null;
  if (actor !== null && (!Number.isSafeInteger(actor) || actor <= 0)) throw invalid("SHIPMENT_INPUT_INVALID", "Người tạo không hợp lệ.");
  return { orderId: orderId(input?.orderId), actorUserId: actor };
}

// Cập nhật vận chuyển (Admin). to_status có thể bỏ trống nếu chỉ nhập mã vận đơn.
function updateShipment(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) throw invalid("SHIPMENT_INPUT_INVALID", "Thiếu dữ liệu yêu cầu.");
  const toStatus = body.to_status ?? null;
  if (toStatus !== null && !STATUSES.includes(toStatus)) {
    throw invalid("SHIPMENT_STATUS_INVALID", "Trạng thái giao hàng không thuộc danh sách đã thống nhất.");
  }
  const trackingCode = text(body.tracking_code, "tracking_code", 50);
  if (trackingCode && !/^[A-Za-z0-9._-]+$/.test(trackingCode)) {
    throw invalid("SHIPMENT_INPUT_INVALID", "Mã vận đơn chỉ gồm chữ, số và . _ -");
  }
  if (!toStatus && !trackingCode) throw invalid("SHIPMENT_INPUT_INVALID", "Cần trạng thái mới hoặc mã vận đơn.");
  let attemptedAt = null;
  if (body.attempted_at !== undefined && body.attempted_at !== null) {
    if (typeof body.attempted_at !== "string" || Number.isNaN(Date.parse(body.attempted_at))) {
      throw invalid("SHIPMENT_INPUT_INVALID", "Thời điểm giao không hợp lệ (ISO 8601).");
    }
    attemptedAt = new Date(body.attempted_at);
  }
  return {
    orderId: orderId(body.order_id),
    toStatus,
    trackingCode,
    carrier: text(body.carrier, "carrier", 50),
    reason: text(body.reason, "reason", 255),
    failureReason: text(body.failure_reason, "failure_reason", 255),
    nextAction: text(body.next_action, "next_action", 255),
    attemptedAt,
  };
}

module.exports = { getShipment, createShipment, updateShipment, SHIPMENT_STATUSES: STATUSES };
