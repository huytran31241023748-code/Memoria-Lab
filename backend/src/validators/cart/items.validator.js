const { AppError } = require("../../utils/app-error");
// Quyên: kiểm tra đầu vào thêm/đổi/xóa dòng giỏ. Chỉ kiểm tra hình thức dữ liệu;
// việc sản phẩm, lựa chọn, thiết kế có tồn tại và thuộc đúng khách hay không do service kiểm tra với SQL.

const MAX_SQL_INT = 2147483647;
const NOTE_MAX_LENGTH = 500; // Đặc tả giỏ GĐ1: ghi chú tối đa 500 ký tự.
const CODE_PATTERN = /^[A-Za-z0-9_]{1,64}$/;
const COMBO_PRODUCT_ID = 8;
const QR_PRODUCT_ID = 7;

function invalid(code, message) {
  return new AppError(400, code, message);
}

function requireUser(input) {
  const userId = input?.user?.id;
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  return userId;
}

function requireBody(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("CART_INPUT_INVALID", "Thiếu dữ liệu sản phẩm cần thêm vào giỏ.");
  }
  return body;
}

// Nhận số nguyên dương (cho phép chuỗi số như "3" từ form). Không nhận số thập phân.
function positiveInt(value, code, message) {
  const number = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;
  if (!Number.isSafeInteger(number) || number <= 0 || number > MAX_SQL_INT) throw invalid(code, message);
  return number;
}

function optionalId(value, code, message) {
  if (value === undefined || value === null || value === "") return null;
  return positiveInt(value, code, message);
}

function normalizeOptions(value) {
  if (value === undefined || value === null) return {};
  if (typeof value !== "object" || Array.isArray(value)) {
    throw invalid("CART_OPTION_INVALID", "Lựa chọn sản phẩm không hợp lệ.");
  }
  const options = {};
  for (const [optionCode, valueCode] of Object.entries(value)) {
    if (!CODE_PATTERN.test(optionCode) || typeof valueCode !== "string" || !CODE_PATTERN.test(valueCode.trim())) {
      throw invalid("CART_OPTION_INVALID", "Lựa chọn sản phẩm không hợp lệ.");
    }
    options[optionCode] = valueCode.trim();
  }
  return options;
}

function normalizeNote(value) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw invalid("CART_NOTE_INVALID", "Ghi chú không hợp lệ.");
  const note = value.normalize("NFC").trim();
  if ([...note].length > NOTE_MAX_LENGTH) {
    throw invalid("CART_NOTE_TOO_LONG", `Ghi chú tối đa ${NOTE_MAX_LENGTH} ký tự.`);
  }
  return note;
}

function normalizeComponents(value) {
  if (!Array.isArray(value) || value.length !== 2) {
    throw invalid("CART_COMBO_INCOMPLETE", "Combo phải có đủ 2 thiết kế (photostrip và khung).");
  }
  const components = value.map((item) => {
    if (!item || typeof item !== "object") {
      throw invalid("CART_COMBO_INCOMPLETE", "Combo phải có đủ 2 thiết kế (photostrip và khung).");
    }
    return {
      componentNo: positiveInt(item.component_no, "CART_COMBO_INCOMPLETE", "Thành phần combo không hợp lệ."),
      designId: positiveInt(item.design_id, "CART_DESIGN_REQUIRED", "Thiếu mã thiết kế của thành phần combo."),
      versionId: positiveInt(item.version_id, "CART_DESIGN_REQUIRED", "Thiếu phiên bản thiết kế của thành phần combo."),
    };
  });
  components.sort((a, b) => a.componentNo - b.componentNo);
  if (components[0].componentNo !== 1 || components[1].componentNo !== 2) {
    throw invalid("CART_COMBO_INCOMPLETE", "Combo phải có thành phần số 1 và số 2.");
  }
  return components;
}

// POST /api/cart/items
// body: product_id, quantity, options {option_code: value_code}, personal_note,
//       design_id + version_id (SP1–SP7), memory_id (chỉ SP7),
//       combo_group_id + components [{component_no, design_id, version_id}] (chỉ SP8).
function addCartItem(input) {
  const userId = requireUser(input);
  const body = requireBody(input);
  const productId = positiveInt(body.product_id, "CART_PRODUCT_INVALID", "Sản phẩm không hợp lệ.");
  const quantity = positiveInt(body.quantity ?? 1, "CART_QUANTITY_INVALID", "Số lượng phải là số nguyên lớn hơn 0.");
  const result = {
    userId,
    productId,
    quantity,
    options: normalizeOptions(body.options),
    personalNote: normalizeNote(body.personal_note),
    designId: null,
    versionId: null,
    comboGroupId: null,
    components: [],
    memoryId: optionalId(body.memory_id, "CART_MEMORY_INVALID", "Trang kỷ niệm không hợp lệ."),
  };
  if (productId === COMBO_PRODUCT_ID) {
    if (body.design_id || body.version_id) {
      throw invalid("CART_INPUT_INVALID", "Combo gửi thiết kế theo từng thành phần, không gửi design_id/version_id chung.");
    }
    result.comboGroupId = positiveInt(body.combo_group_id, "CART_COMBO_INCOMPLETE", "Thiếu nhóm thiết kế của combo.");
    result.components = normalizeComponents(body.components);
  } else {
    if (body.combo_group_id || body.components) {
      throw invalid("CART_INPUT_INVALID", "Chỉ combo (sản phẩm 8) mới có thành phần.");
    }
    result.designId = positiveInt(body.design_id, "CART_DESIGN_REQUIRED", "Vui lòng tạo và lưu thiết kế trước khi thêm vào giỏ.");
    result.versionId = positiveInt(body.version_id, "CART_DESIGN_REQUIRED", "Thiếu phiên bản thiết kế.");
  }
  if (productId === QR_PRODUCT_ID && !result.memoryId) {
    throw invalid("CART_MEMORY_REQUIRED", "Sản phẩm có QR cần gắn trang kỷ niệm trước khi thêm vào giỏ.");
  }
  if (productId !== QR_PRODUCT_ID && result.memoryId) {
    throw invalid("CART_MEMORY_INVALID", "Chỉ sản phẩm 7 mới gắn trang kỷ niệm.");
  }
  return result;
}

// PATCH /api/cart/items/:itemId  body: quantity
function updateCartItem(input) {
  const userId = requireUser(input);
  const itemId = positiveInt(input?.params?.itemId, "CART_ITEM_NOT_FOUND", "Không tìm thấy dòng giỏ hàng.");
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("CART_QUANTITY_INVALID", "Số lượng phải là số nguyên lớn hơn 0.");
  }
  const quantity = positiveInt(body.quantity, "CART_QUANTITY_INVALID", "Số lượng phải là số nguyên lớn hơn 0.");
  return { userId, itemId, quantity };
}

// DELETE /api/cart/items/:itemId
function removeCartItem(input) {
  const userId = requireUser(input);
  const itemId = positiveInt(input?.params?.itemId, "CART_ITEM_NOT_FOUND", "Không tìm thấy dòng giỏ hàng.");
  return { userId, itemId };
}

module.exports = { addCartItem, updateCartItem, removeCartItem, requireUser, MAX_SQL_INT };
