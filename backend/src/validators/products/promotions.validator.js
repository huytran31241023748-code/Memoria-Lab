// Kiểm tra giá giảm, thời gian UTC, sản phẩm áp dụng và khóa chống ghi đè của khuyến mãi.
const { AppError } = require("../../utils/app-error");

function invalid(message) {
  throw new AppError(400, "PROMOTION_VALIDATION_ERROR", message);
}

function id(value) {
  const parsed = Number(value);
  if (!/^[1-9]\d{0,9}$/.test(String(value)) || parsed > 2147483647) invalid("Mã khuyến mãi không hợp lệ.");
  return parsed;
}

function date(value, label) {
  const result = typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) ? new Date(value) : null;
  if (!result || !Number.isFinite(result.getTime()) || result.toISOString() !== value || result.getUTCFullYear() < 1) {
    invalid(label + " không hợp lệ.");
  }
  return result;
}

function fields(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = body?.description ?? "";
  if (!name || name.length > 120) invalid("Nhập tên chương trình từ 1 đến 120 ký tự.");
  if (typeof description !== "string" || description.trim().length > 500) invalid("Mô tả tối đa 500 ký tự.");
  const type = body.type;
  const value = body.value;
  if (!["percent", "fixed"].includes(type)) invalid("Loại giảm giá không hợp lệ.");
  if (!Number.isSafeInteger(value) || value < 1 || (type === "percent" && value > 99)) invalid("Mức giảm phải từ 1% đến 99% hoặc là số tiền dương.");
  const start = date(body.start_at, "Thời gian bắt đầu");
  const end = date(body.end_at, "Thời gian kết thúc");
  if (end <= start) invalid("Thời gian kết thúc phải sau thời gian bắt đầu.");
  if (!Array.isArray(body.product_ids) || !body.product_ids.length
    || body.product_ids.some((productId) => !Number.isInteger(productId) || productId < 1 || productId > 2147483647)) {
    invalid("Chọn ít nhất một sản phẩm hợp lệ.");
  }
  return { name, description: description.trim(), type, value, start, end, products: [...new Set(body.product_ids)] };
}

// request_id giúp tạo idempotent; cập nhật dùng updated_at để phát hiện ghi đè dữ liệu mới hơn.
function create({ body } = {}) {
  const data = fields(body);
  const requestId = body.request_id;
  if (typeof requestId !== "string" || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(requestId)) {
    invalid("Mã yêu cầu không hợp lệ. Mở lại biểu mẫu để thử lại.");
  }
  return { ...data, requestId };
}

function update({ params, body } = {}) {
  return { ...fields(body), id: id(params?.id), version: date(body.updated_at, "Mốc cập nhật") };
}

function status({ params, body } = {}) {
  if (typeof body?.is_active !== "boolean") invalid("Trạng thái khuyến mãi không hợp lệ.");
  return { id: id(params?.id), active: body.is_active, version: date(body.updated_at, "Mốc cập nhật") };
}

module.exports = { id, create, update, status };
