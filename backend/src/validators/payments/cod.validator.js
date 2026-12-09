const { AppError } = require("../../utils/app-error");
// Vũ Huy: kiểm tra đầu vào đăng ký COD và xác nhận thu COD.

function invalid(code, message) {
  return new AppError(400, code, message);
}

function bodyOf(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("COD_INPUT_INVALID", "Thiếu dữ liệu yêu cầu.");
  }
  return body;
}

function orderId(value) {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(id) || id <= 0) throw invalid("ORDER_ID_INVALID", "Mã đơn không hợp lệ.");
  return id;
}

function optionalText(value, field, max) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.trim().length > max) {
    throw invalid("COD_INPUT_INVALID", `Trường ${field} không hợp lệ (tối đa ${max} ký tự).`);
  }
  return value.trim() || null;
}

// POST /api/payments/cod: chỉ nhận order_id. Số tiền phải thu luôn đọc từ orders.grand_total.
function registerCod(input) {
  return { orderId: orderId(bodyOf(input).order_id) };
}

// Dùng trong transaction tạo đơn của Quyên.
function createCodCollection(input) {
  return { orderId: orderId(input?.orderId) };
}

// Xác nhận thu COD (Admin). Bắt buộc: số tiền thực thu, thời điểm thu, căn cứ.
function recordCodCollection(input) {
  const body = bodyOf(input);
  const amount = body.collected_amount;
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw invalid("COD_AMOUNT_INVALID", "Số tiền thực thu phải là số nguyên VND không âm.");
  }
  const evidenceRef = optionalText(body.evidence_ref, "evidence_ref", 255);
  if (!evidenceRef) throw invalid("COD_EVIDENCE_REQUIRED", "Phải có căn cứ xác nhận thu tiền (mã đối soát, số biên nhận).");
  if (typeof body.collected_at !== "string" || Number.isNaN(Date.parse(body.collected_at))) {
    throw invalid("COD_COLLECTED_AT_INVALID", "Thời điểm thu tiền không hợp lệ (ISO 8601).");
  }
  return {
    orderId: orderId(body.order_id),
    collectedAmount: amount,
    collectedAt: new Date(body.collected_at),
    evidenceRef,
    note: optionalText(body.note, "note", 500),
  };
}

module.exports = { registerCod, createCodCollection, recordCodCollection };
