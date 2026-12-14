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

// Quyên 14/12: mỗi dòng giỏ tối đa 99 sản phẩm (nhóm chốt; trước đây không giới hạn, gõ 999 vẫn nhận).
const MAX_LINE_QUANTITY = 99;
function lineQuantity(value) {
  const quantity = positiveInt(value, "CART_QUANTITY_INVALID", "Số lượng phải là số nguyên lớn hơn 0.");
  if (quantity > MAX_LINE_QUANTITY) {
    throw invalid("CART_QUANTITY_TOO_LARGE", `Mỗi sản phẩm tối đa ${MAX_LINE_QUANTITY} trong một dòng giỏ.`);
  }
  return quantity;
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

// SP8: 1 hoặc 2 thành phần (photostrip số 1, khung số 2). Thiếu một thành phần vẫn được lưu vào giỏ
// nhưng dòng giỏ ở trạng thái "Bổ sung ảnh" và không được chọn thanh toán (QUY TẮC THIẾT KẾ 7.5, 8.2).
function normalizeComponents(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 2) {
    throw invalid("CART_COMBO_INCOMPLETE", "Combo gồm tối đa 2 thiết kế (photostrip và khung).");
  }
  const components = value.map((item) => {
    if (!item || typeof item !== "object") {
      throw invalid("CART_COMBO_INCOMPLETE", "Thành phần combo không hợp lệ.");
    }
    return {
      componentNo: positiveInt(item.component_no, "CART_COMBO_INCOMPLETE", "Thành phần combo không hợp lệ."),
      designId: positiveInt(item.design_id, "CART_DESIGN_REQUIRED", "Thiếu mã thiết kế của thành phần combo."),
      versionId: positiveInt(item.version_id, "CART_DESIGN_REQUIRED", "Thiếu phiên bản thiết kế của thành phần combo."),
    };
  });
  components.sort((a, b) => a.componentNo - b.componentNo);
  if (components.some((item) => item.componentNo !== 1 && item.componentNo !== 2)
    || new Set(components.map((item) => item.componentNo)).size !== components.length) {
    throw invalid("CART_COMBO_INCOMPLETE", "Combo chỉ có thành phần số 1 (photostrip) và số 2 (khung), mỗi thành phần một thiết kế.");
  }
  return components;
}

function hasValue(value) {
  return value !== undefined && value !== null && value !== "";
}

// Đọc phần thiết kế của một dòng giỏ. Không gửi thiết kế = dòng "chưa có ảnh" (QUY TẮC 5.2, 8.2).
// SP1–SP7: design_id + version_id. SP8: combo_group_id + components. SP7: memory_id không bắt buộc
// (QR cấp khi tạo đơn, QUY TẮC 13.1); nếu gửi thì chỉ SP7 được gửi.
function readDesign(body, productId) {
  const design = {
    designId: null,
    versionId: null,
    comboGroupId: null,
    components: [],
    memoryId: optionalId(body.memory_id, "CART_MEMORY_INVALID", "Trang kỷ niệm không hợp lệ."),
  };
  if (productId === COMBO_PRODUCT_ID) {
    if (hasValue(body.design_id) || hasValue(body.version_id)) {
      throw invalid("CART_INPUT_INVALID", "Combo gửi thiết kế theo từng thành phần, không gửi design_id/version_id chung.");
    }
    if (hasValue(body.combo_group_id) || hasValue(body.components)) {
      design.comboGroupId = positiveInt(body.combo_group_id, "CART_COMBO_INCOMPLETE", "Thiếu nhóm thiết kế của combo.");
      design.components = normalizeComponents(body.components);
    }
  } else {
    if (hasValue(body.combo_group_id) || hasValue(body.components)) {
      throw invalid("CART_INPUT_INVALID", "Chỉ combo (sản phẩm 8) mới có thành phần.");
    }
    if (hasValue(body.design_id) || hasValue(body.version_id)) {
      design.designId = positiveInt(body.design_id, "CART_DESIGN_REQUIRED", "Thiếu mã thiết kế.");
      design.versionId = positiveInt(body.version_id, "CART_DESIGN_REQUIRED", "Thiếu phiên bản thiết kế.");
    }
  }
  if (productId !== QR_PRODUCT_ID && design.memoryId) {
    throw invalid("CART_MEMORY_INVALID", "Chỉ sản phẩm 7 mới gắn trang kỷ niệm.");
  }
  return design;
}

function hasDesign(design) {
  return Boolean(design.designId || design.comboGroupId);
}

// POST /api/cart/items
// body: product_id, quantity, options {option_code: value_code}, personal_note,
//       design_id + version_id (SP1–SP7, không bắt buộc), memory_id (chỉ SP7, không bắt buộc),
//       combo_group_id + components [{component_no, design_id, version_id}] (chỉ SP8, không bắt buộc).
// Không gửi thiết kế = thêm dòng "chưa có ảnh"; dòng này không được chọn thanh toán.
function addCartItem(input) {
  const userId = requireUser(input);
  const body = requireBody(input);
  const productId = positiveInt(body.product_id, "CART_PRODUCT_INVALID", "Sản phẩm không hợp lệ.");
  const quantity = lineQuantity(body.quantity ?? 1);
  return {
    userId,
    productId,
    quantity,
    options: normalizeOptions(body.options),
    personalNote: normalizeNote(body.personal_note),
    ...readDesign(body, productId),
  };
}

// PATCH /api/cart/items/:itemId
// body: quantity (đổi số lượng) và/hoặc thiết kế mới cho đúng dòng này (nút "Cập nhật vào giỏ" sau khi
// thêm ảnh/hoàn thiện/chỉnh sửa, QUY TẮC 8.4). Thiết kế gửi theo cùng dạng với POST /api/cart/items.
function updateCartItem(input) {
  const userId = requireUser(input);
  const itemId = positiveInt(input?.params?.itemId, "CART_ITEM_NOT_FOUND", "Không tìm thấy dòng giỏ hàng.");
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("CART_QUANTITY_INVALID", "Số lượng phải là số nguyên lớn hơn 0.");
  }
  const designFields = ["design_id", "version_id", "combo_group_id", "components", "memory_id"];
  const wantsDesign = designFields.some((field) => hasValue(body[field]));
  const options = Object.hasOwn(body, "options") ? normalizeOptions(body.options) : null;
  const personalNote = Object.hasOwn(body, "personal_note") ? normalizeNote(body.personal_note) : null;
  if (wantsDesign && (options !== null || personalNote !== null)) {
    throw invalid("CART_INPUT_INVALID", "Vui lòng lưu tùy chọn trước khi cập nhật thiết kế.");
  }
  if (!hasValue(body.quantity) && !wantsDesign && options === null && personalNote === null) {
    throw invalid("CART_QUANTITY_INVALID", "Số lượng phải là số nguyên lớn hơn 0.");
  }
  const quantity = hasValue(body.quantity)
    ? lineQuantity(body.quantity)
    : null;
  return { userId, itemId, quantity, options, personalNote, wantsDesign, body };
}

// DELETE /api/cart/items/:itemId
function removeCartItem(input) {
  const userId = requireUser(input);
  const itemId = positiveInt(input?.params?.itemId, "CART_ITEM_NOT_FOUND", "Không tìm thấy dòng giỏ hàng.");
  return { userId, itemId };
}

// POST /api/cart/merge — chuyển giỏ trên trình duyệt (memoria_cart) vào giỏ tài khoản sau khi đăng nhập
// (QUY TẮC 8.3: không âm thầm bỏ giỏ khách). Khách chưa đăng nhập chỉ có dòng chưa có ảnh nên chỉ nhận
// product_id, quantity, options, personal_note. Tối đa 50 dòng mỗi lần.
const MERGE_MAX_ITEMS = 50;
// Giỏ trình duyệt lưu lựa chọn theo nhãn ("Chất liệu": "Giấy ảnh bóng") hoặc theo mã; service tự đối chiếu
// với product_options/product_option_values. Ở đây chỉ kiểm tra là cặp chuỗi ngắn.
function normalizeRawOptions(value) {
  if (value === undefined || value === null) return {};
  if (typeof value !== "object" || Array.isArray(value)) {
    throw invalid("CART_OPTION_INVALID", "Lựa chọn sản phẩm không hợp lệ.");
  }
  const options = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw !== "string" || key.length > 200 || raw.length > 200) {
      throw invalid("CART_OPTION_INVALID", "Lựa chọn sản phẩm không hợp lệ.");
    }
    options[key.normalize("NFC").trim()] = raw.normalize("NFC").trim();
  }
  return options;
}
function mergeGuestCart(input) {
  const userId = requireUser(input);
  const body = requireBody(input);
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw invalid("CART_MERGE_EMPTY", "Không có dòng giỏ nào cần chuyển.");
  }
  if (body.items.length > MERGE_MAX_ITEMS) {
    throw invalid("CART_MERGE_TOO_MANY", `Mỗi lần chuyển tối đa ${MERGE_MAX_ITEMS} dòng giỏ.`);
  }
  // Giữ nguyên thứ tự; dòng sai định dạng được báo lại theo vị trí, không làm hỏng cả lượt chuyển.
  const items = body.items.map((item, index) => {
    try {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw invalid("CART_INPUT_INVALID", "Dòng giỏ không hợp lệ.");
      }
      const productId = positiveInt(item.product_id, "CART_PRODUCT_INVALID", "Sản phẩm không hợp lệ.");
      return {
        index,
        productId,
        quantity: lineQuantity(item.quantity ?? 1),
        rawOptions: normalizeRawOptions(item.options),
        personalNote: normalizeNote(item.personal_note),
      };
    } catch (error) {
      return { index, error: { code: error.code || "CART_INPUT_INVALID", message: error.message } };
    }
  });
  return { userId, items };
}

module.exports = {
  MAX_LINE_QUANTITY,
  addCartItem, updateCartItem, removeCartItem, mergeGuestCart, readDesign, hasDesign, requireUser, MAX_SQL_INT,
};
