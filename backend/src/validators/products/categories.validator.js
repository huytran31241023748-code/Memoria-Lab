// Kiểm tra mã/tên/trạng thái/version và payload tạo, đổi tên, đổi trạng thái danh mục.
const { AppError } = require("../../utils/app-error");

const coreCodes = ["photostrip", "cards", "frames", "combo"];

// invalid: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function invalid(message) {
  throw new AppError(400, "VALIDATION_ERROR", message);
}

// categoryCode: chỉ nhận mã danh mục nằm trong whitelist.
function categoryCode(value) {
  if (typeof value !== "string" || (!coreCodes.includes(value) && !/^[a-f0-9]{32}$/.test(value))) {
    invalid("Mã danh mục sản phẩm không hợp lệ.");
  }
  return value;
}

// name: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function name(value) {
  const label = typeof value === "string" ? value.normalize("NFC").trim().replace(/\s+/g, " ") : "";
  if (label.length < 3 || label.length > 120) invalid("Tên danh mục phải có từ 3 đến 120 ký tự.");
  return label;
}

// active: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function active(value) {
  if (typeof value !== "boolean") invalid("Trạng thái danh mục không hợp lệ.");
  return value;
}

// version: xác thực mốc updated_at UTC để phát hiện dữ liệu đã thay đổi.
function version(value) {
  const parsed = typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    ? new Date(value) : null;
  if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString() !== value || parsed.getUTCFullYear() < 1) {
    invalid("Mốc cập nhật không hợp lệ. Vui lòng tải lại danh mục.");
  }
  return parsed;
}

// create: chuẩn hóa dữ liệu và mã yêu cầu để retry an toàn.
function create({ body } = {}) {
  const requestId = body?.request_id;
  if (typeof requestId !== "string" || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(requestId)) {
    invalid("Mã yêu cầu không hợp lệ. Mở lại biểu mẫu để thử lại.");
  }
  const description = body.description ?? "";
  if (typeof description !== "string" || description.trim().length > 500) {
    invalid("Mô tả danh mục tối đa 500 ký tự.");
  }
  return {
    code: requestId.toLowerCase().replaceAll("-", ""),
    name: name(body.name),
    description: description.trim(),
    active: active(body.is_active),
  };
}

// rename: kiểm tra mã và tên trước khi đổi tên danh mục.
function rename({ params, body } = {}) {
  return { code: categoryCode(params?.code), name: name(body?.name), version: version(body?.updated_at) };
}

// changeStatus: kiểm tra mã và trạng thái trước khi cập nhật.
function changeStatus({ params, body } = {}) {
  return { code: categoryCode(params?.code), active: active(body?.is_active), version: version(body?.updated_at) };
}

module.exports = { categoryCode, create, rename, changeStatus };
