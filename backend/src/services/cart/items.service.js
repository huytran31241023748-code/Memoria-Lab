const crypto = require("node:crypto");
const { AppError } = require("../../utils/app-error");
const db = require("../../models/payments/db-session.model");
const cartModel = require("../../models/cart/cart.model");
const cartItemModel = require("../../models/cart/cart-item.model");
const validator = require("../../validators/cart/items.validator");
const { buildCartView } = require("./read.service");
// Quyên: thêm, đổi số lượng, xóa dòng giỏ theo tài khoản (đặc tả giỏ GĐ1 mục 1).
// - Khóa nhận diện dòng: sản phẩm + lựa chọn + ghi chú + (thiết kế, phiên bản), combo theo nhóm combo.
//   Trùng toàn bộ thì cộng số lượng; khác thiết kế/phiên bản thì tách dòng.
// - Không lưu giá trong giỏ; không nhận giá, tên hay ảnh từ trình duyệt.
// - Mỗi thao tác chạy trong một transaction; nếu bên gọi truyền transaction (kiểm thử) thì dùng luôn, không commit.

const COMBO_PRODUCT_ID = 8;
const QR_PRODUCT_ID = 7;

const notFound = () => new AppError(404, "CART_ITEM_NOT_FOUND", "Không tìm thấy dòng giỏ hàng.");

// Hash SHA-256 của lựa chọn (sắp theo mã) và ghi chú đã chuẩn hóa: cùng nội dung luôn ra cùng hash.
function customizationHash(options, personalNote) {
  const sorted = Object.fromEntries(Object.entries(options).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return crypto.createHash("sha256").update(JSON.stringify({ options: sorted, personal_note: personalNote })).digest();
}

// Kiểm tra lựa chọn với bảng sản phẩm: mỗi lựa chọn đang bật phải được chọn đúng một giá trị đang bật.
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

async function addCartItem(command) {
  const input = validator.addCartItem(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const product = await cartModel.findProduct({ productId: input.productId }, transaction);
    if (!product) throw new AppError(404, "CART_PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
    if (!product.is_active) throw new AppError(409, "CART_PRODUCT_INACTIVE", "Sản phẩm đã ngừng bán.");

    checkOptions(input.options, await cartModel.findProductOptions({ productId: input.productId }, transaction));

    let previewFileId = null;
    if (input.productId === COMBO_PRODUCT_ID) {
      const group = await cartModel.findOwnedComboGroup({ userId: input.userId, comboGroupId: input.comboGroupId }, transaction);
      if (!group) throw new AppError(404, "CART_DESIGN_NOT_FOUND", "Không tìm thấy nhóm thiết kế combo của bạn.");
      if (input.components[0].designId === input.components[1].designId) {
        throw new AppError(400, "CART_COMBO_INCOMPLETE", "Hai thành phần combo phải là hai thiết kế khác nhau.");
      }
      for (const component of input.components) {
        await requireReadyDesign({ ...input, designId: component.designId, versionId: component.versionId }, transaction);
      }
    } else {
      const design = await requireReadyDesign(input, transaction);
      previewFileId = design.preview_file_id;
    }

    if (input.productId === QR_PRODUCT_ID) {
      const memory = await cartModel.findOwnedMemory({ userId: input.userId, memoryId: input.memoryId }, transaction);
      if (!memory || memory.design_id !== input.designId) {
        throw new AppError(404, "CART_MEMORY_NOT_FOUND", "Không tìm thấy trang kỷ niệm của thiết kế này.");
      }
      if (memory.locked_reason) {
        throw new AppError(409, "CART_MEMORY_LOCKED", "Trang kỷ niệm đang bị khóa, không thể đặt.");
      }
    }

    const hash = customizationHash(input.options, input.personalNote);
    const same = await cartItemModel.findSameCartLine({ ...input, customizationHash: hash }, transaction);
    let line;
    let merged = false;
    if (same) {
      if (input.productId === COMBO_PRODUCT_ID) {
        const current = await cartItemModel.findComponentsOfLine({ cartItemId: same.cart_item_id }, transaction);
        const sameVersions = input.components.every((component) =>
          current.some((row) => row.component_no === component.componentNo
            && row.design_id === component.designId && row.version_id === component.versionId));
        if (!sameVersions) {
          throw new AppError(409, "CART_COMBO_ALREADY_IN_CART",
            "Combo này đã có trong giỏ với phiên bản thiết kế khác. Vui lòng cập nhật dòng trong giỏ.");
        }
      }
      if (input.productId === QR_PRODUCT_ID && same.memory_id !== input.memoryId) {
        throw new AppError(409, "CART_MEMORY_MISMATCH", "Thiết kế này đã có trong giỏ với trang kỷ niệm khác.");
      }
      line = await cartItemModel.addQuantity(
        { userId: input.userId, cartItemId: same.cart_item_id, add: input.quantity }, transaction);
      if (!line) throw new AppError(400, "CART_QUANTITY_TOO_LARGE", "Số lượng quá lớn.");
      merged = true;
    } else {
      line = await cartItemModel.insertCartItem({
        userId: input.userId,
        productId: input.productId,
        optionsJson: JSON.stringify(input.options),
        customizationHash: hash,
        quantity: input.quantity,
        designId: input.designId,
        versionId: input.versionId,
        comboGroupId: input.comboGroupId,
        previewFileId,
        memoryId: input.memoryId,
        personalNote: input.personalNote,
      }, transaction);
      for (const component of input.components) {
        await cartItemModel.insertCartItemComponent({ cartItemId: line.cart_item_id, ...component }, transaction);
      }
    }
    const cart = await buildCartView(input.userId, transaction);
    return { cart_item_id: line.cart_item_id, quantity: line.quantity, merged, cart };
  });
}

async function updateCartItem(command) {
  const input = validator.updateCartItem(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const line = await cartItemModel.updateOwnedCartItem(
      { userId: input.userId, cartItemId: input.itemId, quantity: input.quantity }, transaction);
    if (!line) throw notFound();
    const cart = await buildCartView(input.userId, transaction);
    return { cart_item_id: line.cart_item_id, quantity: line.quantity, cart };
  });
}

async function removeCartItem(command) {
  const input = validator.removeCartItem(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const removed = await cartItemModel.deleteOwnedCartItem({ userId: input.userId, cartItemId: input.itemId }, transaction);
    if (!removed) throw notFound();
    const cart = await buildCartView(input.userId, transaction);
    return { cart_item_id: input.itemId, removed: true, cart };
  });
}

module.exports = { addCartItem, updateCartItem, removeCartItem, customizationHash };
