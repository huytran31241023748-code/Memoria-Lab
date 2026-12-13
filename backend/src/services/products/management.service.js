const model = require("../../models/products/management.model");
const validation = require("../../validators/products/management.validator");
const { AppError } = require("../../utils/app-error");
// Màn quản lý danh sách dùng chung dữ liệu sản phẩm với cửa hàng.
async function writeProduct(action) {
  try {
    return await action();
  } catch (error) {
    if (error.number === 52305) throw new AppError(400, "VALIDATION_ERROR", "Danh mục sản phẩm không tồn tại.");
    throw error;
  }
}
async function createProduct(command) {
  return writeProduct(() => model.create(validation.createProduct(command)));
}
async function updateProduct(command) {
  const changes = validation.updateProduct(command);
  const product = await readAdminProduct(command);
  if (product.is_removed) throw new AppError(409, "PRODUCT_REMOVED", "Khôi phục sản phẩm trước khi chỉnh sửa.");
  if (changes.hasStudio && changes.components) {
    const componentIds = new Set(product.components.map(({ component_no }) => component_no));
    if (changes.components.length !== componentIds.size
        || changes.components.some(({ component_no }) => !componentIds.has(component_no))) {
      throw new AppError(409, "PRODUCT_COMPONENTS_FIXED", "Thành phần đang dùng trong Studio chỉ được đổi tên.");
    }
  }
  if (changes.isActive && !product.is_active && product.components.length !== (changes.productId === 8 ? 2 : 1)) {
    throw new AppError(409, "PRODUCT_COMPONENTS_REQUIRED", "Sản phẩm cần đủ thành phần Studio trước khi mở bán.");
  }
  const updated = await writeProduct(() => model.update(changes));
  if (!updated) throw new AppError(409, "PRODUCT_CHANGED", "Sản phẩm vừa được cập nhật. Hãy mở lại để xem bản mới nhất.");
  return updated;
}
async function archiveProduct(command) {
  const product = await model.archive(validation.archiveProduct(command));
  if (!product) throw new AppError(404, "PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
  return product;
}

async function setRemoval(command) {
  const product = await model.setRemoval(validation.removal(command));
  if (!product) throw new AppError(404, "PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
  return product;
}
async function listAdminProducts(command) {
  return model.list(validation.listAdminProducts(command));
}

async function readAdminProduct(command) {
  const product = await model.quickView(validation.adminProductId(command));
  if (!product) throw new AppError(404, "PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
  return product;
}

async function readSummary(command) {
  return model.summary(validation.summary(command));
}

module.exports = { createProduct, updateProduct, archiveProduct, setRemoval, listAdminProducts, readAdminProduct, readSummary };
