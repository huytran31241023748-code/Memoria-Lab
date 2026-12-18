// Kiểm tra query/payload Admin, preset thành phần, ảnh, khoảng thống kê UTC và điều kiện mở bán.
const { AppError } = require("../../utils/app-error");
const { categoryCode } = require("./categories.validator");
const { getProduct } = require("./detail.validator");

const STATUS = ["active", "hidden", "removed"];
const SORT = ["product_id", "updated_desc", "name_asc", "price_asc", "price_desc"];
const DAY = 86400000;
const SUPPORTED_STUDIO_IDS = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
const DRAFT_LAYOUTS = new Map([
  ["single-frame", ["10x15cm", "single", 1]],
  ["single-card", ["A5", "single", 1]],
  ["strip-3", ["5x15cm", "strip-3", 3]],
  ["strip-4", ["5x15cm", "strip-4", 4]],
  ["postcard", ["10x15cm", "grid-2", 4]],
  ["scrapbook", ["A5", "stack-3", 3]],
]);

// invalid: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function invalid(message) {
  throw new AppError(400, "VALIDATION_ERROR", message);
}

// readText: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function readText(value, max, label) {
  if (typeof value !== "string" || value.length > max) {
    invalid(`${label} không hợp lệ.`);
  }
  return value.trim();
}

// oneOf: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function oneOf(value, allowed, label) {
  if (!allowed.includes(value)) invalid(`${label} không hợp lệ.`);
  return value;
}

// listAdminProducts: chuẩn hóa bộ lọc/phân trang của màn hình Admin.
function listAdminProducts({ query = {} } = {}) {
  const pageRaw = String(query.page ?? "1");
  if (!/^[1-9]\d{0,5}$/.test(pageRaw)) invalid("Số trang không hợp lệ.");
  const status = query.status ? oneOf(query.status, STATUS, "Trạng thái") : null;
  return {
    page: Number(pageRaw),
    search: readText(query.search ?? "", 200, "Từ khóa"),
    category: query.category ? categoryCode(query.category) : null,
    isActive: status && status !== "removed" ? status === "active" : null,
    isRemoved: status === "removed",
    sort: oneOf(query.sort ?? "product_id", SORT, "Thứ tự"),
    hasQr: query.has_qr ? oneOf(query.has_qr, ["true", "false"], "Bộ lọc QR") === "true" : null,
  };
}

// utcDate: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function utcDate(raw) {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) invalid("Ngày phải có định dạng YYYY-MM-DD.");
  const date = new Date(raw + "T00:00:00.000Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== raw || date.getUTCFullYear() < 1) {
    invalid("Ngày thống kê không hợp lệ.");
  }
  return date;
}

// summary: kiểm tra khoảng ngày UTC và giới hạn độ dài kỳ thống kê.
function summary({ query = {} } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const end = utcDate(query.to ?? today);
  const start = query.from === undefined ? new Date(end.getTime() - 29 * DAY) : utcDate(query.from);
  if (start.getUTCFullYear() < 1 || end.getUTCFullYear() >= 9999 || end - start < 0 || end - start >= 366 * DAY) {
    invalid("Khoảng thống kê phải theo thứ tự ngày và tối đa 366 ngày.");
  }
  return { from: start, to: new Date(end.getTime() + DAY) };
}

// adminProductId: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function adminProductId(command) {
  const { productId } = getProduct(command);
  if (productId > 2147483647) invalid("Mã sản phẩm không hợp lệ.");
  return productId;
}

// removal: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function removal(command) {
  const productId = adminProductId(command);
  if (typeof command.body?.remove !== "boolean") invalid("Trạng thái xóa hoặc khôi phục không hợp lệ.");
  return { productId, remove: command.body.remove };
}

// readImage: chỉ chấp nhận đường dẫn ảnh nội bộ hoặc HTTPS hợp lệ.
function readImage(value) {
  const path = readText(value, 512, "Đường dẫn ảnh");
  if (/^\/?images\/(?:[a-z0-9_-]+\/)*[a-z0-9._-]+\.(?:webp|jpe?g|png|avif)$/i.test(path)) {
    return path.replace(/^\//, "");
  }
  if (/^\/api\/products\/media\/[0-9a-f]{64}\.(?:jpeg|png|webp)$/.test(path)) return path;
  const url = URL.parse(path);
  if (!url || url.protocol !== "https:" || url.username || url.password) {
    invalid("Ảnh phải dùng đường dẫn trong thư mục images hoặc URL HTTPS công khai.");
  }
  return path;
}

// readProductFields: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function readProductFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Dữ liệu sản phẩm không hợp lệ.");
  const name = readText(body.name, 200, "Tên sản phẩm");
  if (!name) invalid("Vui lòng nhập tên sản phẩm.");
  const category = categoryCode(body.category_code);
  if (!["string", "number"].includes(typeof body.base_price) || !/^\d+$/.test(String(body.base_price))
      || !Number.isSafeInteger(Number(body.base_price))) {
    invalid("Giá bán phải là số nguyên VND từ 0 trở lên.");
  }
  const description = readText(body.description ?? "", 2000, "Mô tả");
  return { name, category, price: Number(body.base_price), description };
}

// readImages: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function readImages(images) {
  if (!Array.isArray(images) || images.length > 5) invalid("Chỉ có thể thêm tối đa 5 ảnh.");
  return [...new Set(images.map(readImage))];
}

// createProduct: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function createProduct({ body } = {}) {
  const fields = readProductFields(body);
  const requestId = body.request_id;
  if (typeof requestId !== "string" || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(requestId)) {
    invalid("Mã yêu cầu không hợp lệ. Mở lại form để thử lại.");
  }
  return { requestId, ...fields, images: readImages(body.images ?? []) };
}

// readVersion: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function readVersion(value) {
  if (value === null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
    invalid("Mốc cập nhật không hợp lệ. Vui lòng tải lại sản phẩm.");
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== value || date.getUTCFullYear() < 1) {
    invalid("Mốc cập nhật không hợp lệ. Vui lòng tải lại sản phẩm.");
  }
  return date;
}

// readComponents: kiểm tra số lượng và preset thành phần theo loại sản phẩm.
function readComponents(items, hasStudio) {
  if (!Array.isArray(items) || items.length > 2) invalid("Sản phẩm có tối đa 2 thành phần.");
  const components = items.map((item, index) => {
    const name = readText(item?.name, 200, "Tên thành phần");
    if (!name) invalid("Vui lòng nhập tên thành phần.");
    if (hasStudio) {
      if (![1, 2].includes(item.component_no)) invalid("Mã thành phần không hợp lệ.");
      return { component_no: item.component_no, name };
    }
    const layout = DRAFT_LAYOUTS.get(item.preset);
    if (!layout) invalid("Bố cục thành phần không hợp lệ.");
    return {
      component_no: index + 1, name, physical_size: layout[0], layout: layout[1],
      min_photos: layout[2], max_photos: layout[2],
    };
  });
  if (new Set(components.map((item) => item.component_no)).size !== components.length) invalid("Thành phần bị trùng.");
  return components;
}

// updateProduct: kiểm tra payload cập nhật và điều kiện được phép mở bán.
function updateProduct(command) {
  const { body } = command;
  const fields = readProductFields(body);
  const productId = adminProductId(command);
  const hasStudio = SUPPORTED_STUDIO_IDS.has(productId);
  if (typeof body.is_active !== "boolean") invalid("Trạng thái sản phẩm không hợp lệ.");
  const version = readVersion(body.updated_at);
  if (body.is_active && !hasStudio) {
    throw new AppError(409, "PRODUCT_STUDIO_UNAVAILABLE", "Sản phẩm cần luồng Studio và đặt hàng trước khi mở bán.");
  }
  return {
    ...fields, productId, hasStudio, version, isActive: body.is_active,
    images: body.images === undefined ? null : readImages(body.images),
    components: body.components === undefined ? null : readComponents(body.components, hasStudio),
  };
}

module.exports = {
  listAdminProducts,
  adminProductId,
  removal,
  summary,
  createProduct,
  updateProduct,
  archiveProduct: adminProductId,
};
