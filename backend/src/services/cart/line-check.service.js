const { AppError } = require("../../utils/app-error");
const cartModel = require("../../models/cart/cart.model");
// Quyên: kiểm tra dùng chung khi thêm vào giỏ và khi tạo đơn (kiểm tra lại lúc đặt),
// để hai nơi không có hai bộ quy tắc khác nhau.

// Mỗi lựa chọn đang bật của sản phẩm phải được chọn đúng một giá trị đang bật; không nhận lựa chọn lạ.
function checkOptions(chosen, rows) {
  const active = {};
  const labels = {};
  for (const row of rows) {
    if (!row.option_active) continue;
    labels[row.option_code] = row.option_label;
    const option = (active[row.option_code] ||= new Set());
    if (row.value_code && row.value_active) option.add(row.value_code);
  }
  for (const [optionCode, valueCode] of Object.entries(chosen)) {
    if (!active[optionCode] || !active[optionCode].has(valueCode)) {
      throw new AppError(400, "CART_OPTION_INVALID", "Lựa chọn không có hoặc đã ngừng áp dụng cho sản phẩm này.");
    }
  }
  for (const optionCode of Object.keys(active)) {
    if (!(optionCode in chosen)) {
      throw new AppError(400, "CART_OPTION_REQUIRED", `Vui lòng chọn ${labels[optionCode] || optionCode}.`);
    }
  }
}

// File dùng được: đúng loại (preview/print), đã ready, chưa xóa, thuộc đúng khách.
function usableFile(found, kind, userId) {
  return Boolean(found[`${kind}_file_id`])
    && found[`${kind}_purpose`] === kind
    && found[`${kind}_status`] === "ready"
    && !found[`${kind}_deleted_at`]
    && found[`${kind}_owner`] === userId;
}

// Thiết kế phải thuộc khách, đúng sản phẩm, phiên bản thuộc thiết kế, đã có ảnh xem trước và file in dùng được.
// Dùng cả khi thêm giỏ và khi tạo đơn: file hợp lệ lúc thêm giỏ nhưng sau đó bị xóa/lỗi cũng bị phát hiện.
async function requireReadyDesign({ userId, productId, designId, versionId, comboGroupId }, transaction) {
  const found = await cartModel.findOwnedDesignVersion({ userId, productId, designId, versionId }, transaction);
  if (!found || (comboGroupId ?? null) !== (found.combo_group_id ?? null)) {
    throw new AppError(404, "CART_DESIGN_NOT_FOUND", "Không tìm thấy thiết kế hoặc phiên bản thiết kế của bạn.");
  }
  if (!usableFile(found, "preview", userId) || !usableFile(found, "print", userId)) {
    throw new AppError(409, "CART_DESIGN_NOT_READY", "Thiết kế chưa có ảnh xem trước hoặc file in hợp lệ. Vui lòng lưu lại thiết kế.");
  }
  return found;
}

// Thêm/cập nhật giỏ: thiết kế phải thuộc khách, đúng sản phẩm, phiên bản thuộc thiết kế.
// Không bắt file đã sẵn sàng: thiết kế đang thiếu ảnh/chưa hoàn thiện vẫn được lưu vào giỏ để khách làm tiếp,
// dòng đó chỉ không được chọn thanh toán (QUY TẮC 5.2, 8.2). Lúc tạo đơn vẫn dùng requireReadyDesign.
async function requireOwnedDesign({ userId, productId, designId, versionId, comboGroupId }, transaction) {
  const found = await cartModel.findOwnedDesignVersion({ userId, productId, designId, versionId }, transaction);
  if (!found || (comboGroupId ?? null) !== (found.combo_group_id ?? null)) {
    throw new AppError(404, "CART_DESIGN_NOT_FOUND", "Không tìm thấy thiết kế hoặc phiên bản thiết kế của bạn.");
  }
  return found;
}

// So khổ in bỏ khác biệt cách viết: "5x15cm" = "5 × 15 cm" = "5x15".
function sameSize(a, b) {
  const normalize = (value) => String(value ?? "").toLowerCase().replace(/×/g, "x").replace(/\s+/g, "").replace(/cm$/, "");
  return normalize(a) !== "" && normalize(a) === normalize(b);
}

// SP8: đúng một photostrip (thành phần 1) và một ảnh khung (thành phần 2), cùng nhóm combo của khách.
// Thành phần của từng bản thiết kế được xác định từ mẫu (template_products) và khổ in của phiên bản,
// đối chiếu product_components; không tin riêng component_no do trình duyệt gửi lên.
// requireComplete = true (tạo đơn): bắt đủ 2 thành phần và file sẵn sàng.
// requireComplete = false (thêm/cập nhật giỏ): nhận 1–2 thành phần, file có thể chưa sẵn sàng.
async function requireComboComponents({ userId, productId, comboGroupId, components, requireComplete = true }, transaction) {
  if (requireComplete && (components.length !== 2 || new Set(components.map((c) => c.designId)).size !== 2)) {
    throw new AppError(400, "CART_COMBO_INCOMPLETE", "Combo phải có đủ 2 thiết kế khác nhau (photostrip và khung).");
  }
  if (new Set(components.map((c) => c.designId)).size !== components.length) {
    throw new AppError(400, "CART_COMBO_INCOMPLETE", "Hai thành phần combo phải là hai thiết kế khác nhau.");
  }
  const specs = await cartModel.findProductComponents({ productId }, transaction);
  for (const component of components) {
    const spec = specs.find((row) => row.component_no === component.componentNo);
    const check = requireComplete ? requireReadyDesign : requireOwnedDesign;
    const found = await check({
      userId, productId, designId: component.designId, versionId: component.versionId, comboGroupId,
    }, transaction);
    const templateComponents = String(found.component_nos ?? "").split(",").filter(Boolean).map(Number);
    if (!spec || !templateComponents.includes(component.componentNo) || !sameSize(found.physical_size, spec.physical_size)) {
      throw new AppError(400, "CART_COMBO_COMPONENT_MISMATCH",
        `Thiết kế thành phần ${component.componentNo} không đúng quy cách ${spec ? `${spec.name} (${spec.physical_size})` : "của combo"}.`);
    }
  }
}

// Tình trạng hai file (xem trước, in) của một phiên bản thiết kế, đọc từ dữ liệu giỏ:
// ready = cả hai đã sẵn sàng; processing = đang tải/kiểm tra; missing = chưa tạo đủ file (chưa hoàn thiện);
// invalid = file lỗi, đã xóa, sai loại hoặc không thuộc khách.
function fileState(row, userId) {
  const states = ["preview", "print"].map((kind) => {
    const previewId = "version_preview_file_id" in row ? row.version_preview_file_id : row.preview_file_id;
    const fileId = kind === "preview" ? previewId : row.print_file_id;
    if (!fileId) return "missing";
    if (row[`${kind}_deleted_at`] || row[`${kind}_purpose`] !== kind || row[`${kind}_owner`] !== userId) return "invalid";
    if (row[`${kind}_status`] === "ready") return "ready";
    if (row[`${kind}_status`] === "pending") return "processing";
    return "invalid";
  });
  for (const state of ["invalid", "processing", "missing"]) {
    if (states.includes(state)) return state;
  }
  return "ready";
}

// Trạng thái và nút của một dòng giỏ theo QUY TẮC THIẾT KẾ Bảng 6. Chỉ "ready" được chọn thanh toán.
const LINE_STATUS = {
  unavailable: { label: "Sản phẩm/lựa chọn không còn khả dụng", action: "Đổi lựa chọn hoặc Xóa" },
  no_photos: { label: "Chưa có ảnh", action: "Thêm ảnh" },
  missing_photos: { label: "Có ảnh nhưng còn thiếu", action: "Bổ sung ảnh" },
  processing: { label: "Đang tải/xử lý ảnh", action: null },
  not_finalized: { label: "Đủ ảnh nhưng chưa hoàn thiện", action: "Hoàn thiện" },
  invalid: { label: "File/thiết kế không còn hợp lệ", action: "Kiểm tra lại" },
  ready: { label: "Đã hoàn thiện", action: "Chỉnh sửa" },
};

// row: dòng giỏ (findOwnedCart); components: thành phần combo của dòng (findOwnedCartComponents);
// unavailableReason: lý do sản phẩm/lựa chọn không còn bán (null nếu còn).
function classifyLine({ row, components, unavailableReason, userId }) {
  let status;
  if (unavailableReason) status = "unavailable";
  else if (row.product_id === 8) {
    if (!row.combo_group_id || components.length === 0) status = "no_photos";
    else if (components.length < 2) status = "missing_photos";
    else {
      const states = components.map((component) => fileState(component, userId));
      status = states.includes("invalid") ? "invalid"
        : states.includes("processing") ? "processing"
          : states.includes("missing") ? "not_finalized" : "ready";
    }
  } else if (!row.design_id) status = "no_photos";
  else {
    const state = fileState(row, userId);
    status = state === "missing" ? "not_finalized" : state;
  }
  return { status, status_label: LINE_STATUS[status].label, action: LINE_STATUS[status].action, checkout_eligible: status === "ready" };
}

// SP7: trang kỷ niệm phải của khách, gắn đúng thiết kế và chưa bị khóa.
async function requireUsableMemory({ userId, memoryId, designId }, transaction) {
  const memory = await cartModel.findOwnedMemory({ userId, memoryId }, transaction);
  if (!memory || memory.design_id !== designId) {
    throw new AppError(404, "CART_MEMORY_NOT_FOUND", "Không tìm thấy trang kỷ niệm của thiết kế này.");
  }
  if (memory.locked_reason) {
    throw new AppError(409, "CART_MEMORY_LOCKED", "Trang kỷ niệm đang bị khóa, không thể đặt.");
  }
  return memory;
}

module.exports = {
  checkOptions,
  requireReadyDesign,
  requireOwnedDesign,
  requireComboComponents,
  requireUsableMemory,
  sameSize,
  fileState,
  classifyLine,
  LINE_STATUS,
};
