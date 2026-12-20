const crypto = require("node:crypto");
const { AppError } = require("../../utils/app-error");
const db = require("../../models/payments/db-session.model");
const cartModel = require("../../models/cart/cart.model");
const cartItemModel = require("../../models/cart/cart-item.model");
const validator = require("../../validators/cart/items.validator");
const { buildCartView } = require("./read.service");
const { checkOptions, requireOwnedDesign, requireComboComponents, requireUsableMemory } = require("./line-check.service");
// Quyên: thêm, đổi số lượng, xóa dòng giỏ theo tài khoản (đặc tả giỏ GĐ1 mục 1).
// - Khóa nhận diện dòng: sản phẩm + lựa chọn + ghi chú + (thiết kế, phiên bản), combo theo nhóm combo.
//   Trùng toàn bộ thì cộng số lượng; khác thiết kế/phiên bản thì tách dòng.
// - Không lưu giá trong giỏ; không nhận giá, tên hay ảnh từ trình duyệt.
// - Mỗi thao tác chạy trong một transaction; nếu bên gọi truyền transaction (kiểm thử) thì dùng luôn, không commit.
// - QUY TẮC THIẾT KẾ 10/12: được thêm dòng chưa có ảnh; thiết kế chưa đủ ảnh/chưa hoàn thiện vẫn lưu được,
//   dòng đó chỉ không được chọn thanh toán. SP7 không cần trang kỷ niệm ở giỏ (QR cấp khi tạo đơn).

const COMBO_PRODUCT_ID = 8;
const QR_PRODUCT_ID = 7;

const notFound = () => new AppError(404, "CART_ITEM_NOT_FOUND", "Không tìm thấy dòng giỏ hàng.");

// Hash SHA-256 của lựa chọn (sắp theo mã) và ghi chú đã chuẩn hóa: cùng nội dung luôn ra cùng hash.
function customizationHash(options, personalNote) {
  const sorted = Object.fromEntries(Object.entries(options).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return crypto.createHash("sha256").update(JSON.stringify({ options: sorted, personal_note: personalNote })).digest();
}

// Kiểm tra phần thiết kế gửi kèm (nếu có) thuộc đúng khách/sản phẩm. Trả preview_file_id để giỏ hiển thị.
async function checkDesign(input, transaction) {
  if (input.productId === COMBO_PRODUCT_ID) {
    if (input.comboGroupId) {
      const group = await cartModel.findOwnedComboGroup({ userId: input.userId, comboGroupId: input.comboGroupId }, transaction);
      if (!group) throw new AppError(404, "CART_DESIGN_NOT_FOUND", "Không tìm thấy nhóm thiết kế combo của bạn.");
      await requireComboComponents({
        userId: input.userId,
        productId: input.productId,
        comboGroupId: input.comboGroupId,
        components: input.components,
        requireComplete: false,
      }, transaction);
    }
  } else if (input.designId) {
    const design = await requireOwnedDesign({ ...input, comboGroupId: null }, transaction);
    if (input.memoryId) {
      await requireUsableMemory({ userId: input.userId, memoryId: input.memoryId, designId: input.designId }, transaction);
    }
    return design.preview_file_id ?? null;
  }
  if (input.memoryId) {
    throw new AppError(400, "CART_MEMORY_INVALID", "Trang kỷ niệm chỉ gắn được khi dòng giỏ đã có thiết kế.");
  }
  return null;
}

async function addCartItem(command) {
  // Kiểm tra yêu cầu trước khi khóa dữ liệu giỏ. Dòng cá nhân hóa gắn với phiên bản hoặc bộ thành phần của đúng sản phẩm.
  const input = validator.addCartItem(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const product = await cartModel.findProduct({ productId: input.productId }, transaction);
    if (!product) throw new AppError(404, "CART_PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
    if (!product.is_active) throw new AppError(409, "CART_PRODUCT_INACTIVE", "Sản phẩm đã ngừng bán.");

    checkOptions(input.options, await cartModel.findProductOptions({ productId: input.productId }, transaction));

    const previewFileId = await checkDesign(input, transaction);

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
      if (input.productId === QR_PRODUCT_ID && input.memoryId && same.memory_id !== input.memoryId) {
        throw new AppError(409, "CART_MEMORY_MISMATCH", "Thiết kế này đã có trong giỏ với trang kỷ niệm khác.");
      }
      line = await cartItemModel.addQuantity(
        { userId: input.userId, cartItemId: same.cart_item_id, add: input.quantity }, transaction);
      if (!line) throw new AppError(400, "CART_QUANTITY_TOO_LARGE", "Mỗi sản phẩm tối đa 99 trong một dòng giỏ.");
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

// Khi cập nhật, giữ nguyên định danh dòng giỏ và kiểm tra lựa chọn đã lưu cùng phiên bản mới trước khi ghi.
// PATCH /api/cart/items/:itemId — đổi số lượng và/hoặc gắn thiết kế mới cho đúng dòng ("Cập nhật vào giỏ").
// Thiết kế mới phải cùng sản phẩm của dòng. Không tạo dòng mới; nếu thiết kế đó đã nằm ở một dòng khác
// cùng lựa chọn thì báo để khách xử lý, không tự gộp hay xóa dòng nào.
async function updateCartItem(command) {
  const input = validator.updateCartItem(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    let line = await cartItemModel.findOwnedLine({ userId: input.userId, cartItemId: input.itemId }, transaction);
    if (!line) throw notFound();
    const productId = line.product_id;
    if (input.wantsDesign) {
      const design = validator.readDesign(input.body, productId);
      if (!validator.hasDesign(design)) {
        throw new AppError(400, "CART_DESIGN_REQUIRED", "Thiếu thiết kế cần cập nhật vào dòng giỏ.");
      }
      const target = { userId: input.userId, productId, ...design };
      const previewFileId = await checkDesign(target, transaction);
      const same = await cartItemModel.findSameCartLine({
        ...target, customizationHash: line.customization_hash,
      }, transaction);
      if (same && same.cart_item_id !== line.cart_item_id) {
        throw new AppError(409, "CART_LINE_DUPLICATE",
          "Thiết kế này đã có ở một dòng khác trong giỏ. Vui lòng đổi số lượng ở dòng đó hoặc xóa bớt một dòng.");
      }
      line = await cartItemModel.setLineDesign({
        userId: input.userId,
        cartItemId: line.cart_item_id,
        designId: design.designId,
        versionId: design.versionId,
        comboGroupId: design.comboGroupId,
        previewFileId,
        memoryId: design.memoryId ?? (design.designId === line.design_id ? line.memory_id : null),
      }, transaction);
      if (productId === COMBO_PRODUCT_ID) {
        await cartItemModel.deleteComponentsOfLine({ cartItemId: line.cart_item_id }, transaction);
        for (const component of design.components) {
          await cartItemModel.insertCartItemComponent({ cartItemId: line.cart_item_id, ...component }, transaction);
        }
      }
    }
    let customization;
    if (input.options !== null || input.personalNote !== null) {
      const product = await cartModel.findProduct({ productId }, transaction);
      if (!product?.is_active) throw new AppError(409, "CART_PRODUCT_INACTIVE", "Sản phẩm đã ngừng bán.");
      const options = input.options ?? JSON.parse(line.options_json || "{}");
      const personalNote = input.personalNote ?? line.personal_note;
      checkOptions(options, await cartModel.findProductOptions({ productId }, transaction));
      const hash = customizationHash(options, personalNote);
      const same = await cartItemModel.findSameCartLine({
        userId: input.userId, productId, customizationHash: hash,
        designId: line.design_id, versionId: line.version_id, comboGroupId: line.combo_group_id,
      }, transaction);
      if (same && same.cart_item_id !== line.cart_item_id) {
        throw new AppError(409, "CART_LINE_DUPLICATE",
          "Lựa chọn và thiết kế này đã có ở một dòng khác. Vui lòng cập nhật số bản in ở dòng đó.");
      }
      customization = { optionsJson: JSON.stringify(options), customizationHash: hash, personalNote };
    }
    if (input.quantity || customization) {
      line = await cartItemModel.updateOwnedCartItem(
        { userId: input.userId, cartItemId: input.itemId, quantity: input.quantity, ...customization }, transaction);
      if (!line) throw notFound();
    }
    const cart = await buildCartView(input.userId, transaction);
    return { cart_item_id: line.cart_item_id, quantity: line.quantity, cart };
  });
}

// Đổi lựa chọn của giỏ trình duyệt (theo nhãn hoặc theo mã) sang mã lựa chọn của sản phẩm.
// Trả null nếu có lựa chọn không nhận ra để báo lại cho khách, không tự chọn thay.
function mapGuestOptions(rawOptions, optionRows) {
  const mapped = {};
  for (const [key, raw] of Object.entries(rawOptions)) {
    const option = optionRows.find((row) => row.option_code === key)
      || optionRows.find((row) => String(row.option_label).normalize("NFC").trim() === key);
    if (!option) return null;
    const value = optionRows.find((row) => row.option_code === option.option_code
      && (row.value_code === raw || String(row.value_label).normalize("NFC").trim() === raw));
    if (!value) return null;
    mapped[option.option_code] = value.value_code;
  }
  return mapped;
}

// POST /api/cart/merge — sau khi đăng nhập, chuyển các dòng giỏ trên trình duyệt vào giỏ tài khoản
// (QUY TẮC 8.3). Dòng trùng được cộng số lượng theo đúng quy tắc của addCartItem (không mỗi trang một kiểu).
// Dòng không chuyển được (sản phẩm ngừng bán, lựa chọn không còn) được trả lại trong `skipped` kèm lý do,
// để giao diện giữ lại và báo khách, không âm thầm bỏ.
async function mergeGuestCart(command) {
  const input = validator.mergeGuestCart(command);
  return db.runInTransaction(command?.transaction, async (transaction) => {
    const merged = [];
    const skipped = [];
    for (const item of input.items) {
      if (item.error) {
        skipped.push({ index: item.index, code: item.error.code, message: item.error.message });
        continue;
      }
      const product = await cartModel.findProduct({ productId: item.productId }, transaction);
      if (!product || !product.is_active) {
        skipped.push({ index: item.index, code: "CART_PRODUCT_INACTIVE", message: "Sản phẩm không còn bán." });
        continue;
      }
      const optionRows = await cartModel.findProductOptions({ productId: item.productId }, transaction);
      const options = mapGuestOptions(item.rawOptions, optionRows);
      try {
        if (!options) throw new AppError(400, "CART_OPTION_INVALID", "Lựa chọn của sản phẩm không còn áp dụng.");
        checkOptions(options, optionRows);
      } catch (error) {
        skipped.push({ index: item.index, code: error.code || "CART_OPTION_INVALID", message: error.message });
        continue;
      }
      const hash = customizationHash(options, item.personalNote);
      const line = { userId: input.userId, productId: item.productId, designId: null, versionId: null, comboGroupId: null };
      const same = await cartItemModel.findSameCartLine({ ...line, customizationHash: hash }, transaction);
      let saved;
      if (same) {
        saved = await cartItemModel.addQuantity(
          { userId: input.userId, cartItemId: same.cart_item_id, add: item.quantity }, transaction);
        if (!saved) {
          skipped.push({ index: item.index, code: "CART_QUANTITY_TOO_LARGE", message: "Mỗi sản phẩm tối đa 99 trong một dòng giỏ." });
          continue;
        }
      } else {
        saved = await cartItemModel.insertCartItem({
          ...line,
          optionsJson: JSON.stringify(options),
          customizationHash: hash,
          quantity: item.quantity,
          previewFileId: null,
          memoryId: null,
          personalNote: item.personalNote,
        }, transaction);
      }
      merged.push({ index: item.index, cart_item_id: saved.cart_item_id, merged: Boolean(same) });
    }
    const cart = await buildCartView(input.userId, transaction);
    return { merged, skipped, cart };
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

module.exports = { addCartItem, updateCartItem, removeCartItem, mergeGuestCart, customizationHash };
