const { AppError } = require("../utils/app-error");

const TOPICS = new Set(["product", "order", "feedback", "other"]);
const STATUSES = new Set(["new", "resolved"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function invalid(message) {
  return new AppError(400, "CONTACT_INPUT_INVALID", message);
}

function field(value, max, label, required = false) {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string") throw invalid(`${label} không hợp lệ.`);
  const text = value.trim();
  if (required && !text) throw invalid(`Vui lòng nhập ${label.toLowerCase()}.`);
  if (text.length > max || /\u0000/.test(text)) throw invalid(`${label} không hợp lệ hoặc quá dài.`);
  return text;
}

// Bắt buộc mã gửi hợp lệ và bỏ yêu cầu có dữ liệu trong trường bẫy. Chuẩn hóa email, điện thoại và mã đơn trước khi so sánh lần gửi lại.
function submitContact({ body }) {
  if (!body || Array.isArray(body) || typeof body !== "object" || body.website) {
    throw invalid("Thông tin yêu cầu không hợp lệ.");
  }
  if (typeof body.request_id !== "string" || !UUID.test(body.request_id)) throw invalid("Mã gửi yêu cầu không hợp lệ.");
  const fullName = field(body.full_name, 100, "Họ và tên", true);
  const email = field(body.email, 254, "Email", true).toLowerCase();
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) {
    throw invalid("Vui lòng kiểm tra lại địa chỉ email.");
  }
  const phone = field(body.phone, 25, "Số điện thoại").replace(/[ .()-]/g, "");
  if (phone && !/^\+?\d{8,15}$/.test(phone)) throw invalid("Số điện thoại không hợp lệ.");
  if (!TOPICS.has(body.topic)) throw invalid("Vui lòng chọn chủ đề liên hệ.");
  const orderCode = field(body.order_code, 65, "Mã đơn hàng").replace(/^#/, "").toUpperCase();
  if (orderCode && !/^[A-Z0-9_-]{1,64}$/.test(orderCode)) throw invalid("Mã đơn hàng không hợp lệ.");
  const message = field(body.message, 2000, "Nội dung yêu cầu", true);
  return { requestId: body.request_id, fullName, email, phone: phone || null, topic: body.topic,
    orderCode: orderCode || null, message };
}

function contactId(value) {
  const id = typeof value === "string" && /^\d{1,10}$/.test(value) ? Number(value) : 0;
  if (id < 1 || id > 2_147_483_647) throw invalid("Mã yêu cầu không hợp lệ.");
  return id;
}

// Trạng thái là bộ lọc tùy chọn. Before được chuyển thành cursor mã yêu cầu cho trang tiếp theo.
function listContacts({ query }) {
  const { status, before } = query;
  if (status !== undefined && !STATUSES.has(status)) throw invalid("Trạng thái lọc không hợp lệ.");
  return { status: status ?? null, beforeId: before === undefined ? null : contactId(before) };
}

function updateContactStatus({ params, body }) {
  if (!STATUSES.has(body?.status)) throw invalid("Trạng thái yêu cầu không hợp lệ.");
  return { contactId: contactId(params.contactId), status: body.status };
}

module.exports = { submitContact, listContacts, updateContactStatus };
