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

// Thiết kế phải thuộc khách, đúng sản phẩm, phiên bản thuộc thiết kế, đã có ảnh xem trước và file in.
async function requireReadyDesign({ userId, productId, designId, versionId, comboGroupId }, transaction) {
  const found = await cartModel.findOwnedDesignVersion({ userId, productId, designId, versionId }, transaction);
  if (!found || (comboGroupId ?? null) !== (found.combo_group_id ?? null)) {
    throw new AppError(404, "CART_DESIGN_NOT_FOUND", "Không tìm thấy thiết kế hoặc phiên bản thiết kế của bạn.");
  }
  if (!found.preview_file_id || !found.print_file_id) {
    throw new AppError(409, "CART_DESIGN_NOT_READY", "Thiết kế chưa có ảnh xem trước hoặc file in. Vui lòng lưu lại thiết kế.");
  }
  return found;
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

module.exports = { checkOptions, requireReadyDesign, requireUsableMemory };
