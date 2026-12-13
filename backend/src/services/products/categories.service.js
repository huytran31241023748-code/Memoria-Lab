const model = require("../../models/products/categories.model");
const validation = require("../../validators/products/categories.validator");
const { AppError } = require("../../utils/app-error");

function notFound() {
  return new AppError(404, "CATEGORY_NOT_FOUND", "Không tìm thấy danh mục.");
}

async function detail({ params } = {}) {
  const category = await model.detail(validation.categoryCode(params?.code));
  if (!category) throw notFound();
  return category;
}

async function write(operation) {
  try {
    return await operation();
  } catch (error) {
    if ((error.number === 2601 || error.number === 2627) && error.message.includes("UQ_product_categories_name")) {
      throw new AppError(409, "CATEGORY_NAME_DUPLICATE", "Tên danh mục này đã được sử dụng.");
    }
    throw error;
  }
}

function create(command) {
  return write(() => model.create(validation.create(command)));
}

async function update(changes) {
  const category = await write(() => model.update(changes));
  if (category) return category;
  if (!await model.detail(changes.code)) throw notFound();
  throw new AppError(409, "CATEGORY_CHANGED", "Danh mục vừa được cập nhật. Hãy tải lại trước khi sửa.");
}

module.exports = {
  list: model.list,
  listPublic: model.listPublic,
  detail,
  create,
  rename: (command) => update(validation.rename(command)),
  changeStatus: (command) => update(validation.changeStatus(command)),
};
