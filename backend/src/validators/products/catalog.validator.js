// Whitelist và chuẩn hóa query catalog gồm tìm kiếm, danh mục, chất liệu, kích thước, chủ đề, QR, khoảng giá và sort.

const { AppError } = require("../../utils/app-error");

const { categoryCode } = require("./categories.validator");

const ALLOWED_MATERIALS = [
  "Giấy ảnh bóng",
  "Giấy mỹ thuật nhám",
  "Giấy ảnh",
  "Gỗ MDF",
  "Giấy bìa mỹ thuật",
  "Giấy ảnh mờ",
];

const ALLOWED_SIZES = [
  "5 × 15 cm",
  "10 × 15 cm",
  "A5",
];

const ALLOWED_THEMES = [
  "Hàn Quốc",
  "Vintage",
  "Y2K",
];

const ALLOWED_SORTS = [
  "price_asc",
  "price_desc",
  "name_asc",
  "name_desc",
];

// invalid: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function invalid(message) {
  throw new AppError(400, "VALIDATION_ERROR", message);
}

// optionalString: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function optionalString(value, field, maxLength = 100) {
  if (value === undefined || value === "") return undefined;

  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maxLength
  ) {
    invalid(`${field} không hợp lệ.`);
  }

  return value.trim();
}

// listProducts: chuẩn hóa toàn bộ query lọc và sắp xếp catalog.
function listProducts(input = {}) {
  const query = input.query || {};

  const search = optionalString(query.search, "search", 200);
  const category = optionalString(query.category, "category");
  const material = optionalString(query.material, "material");
  const physicalSize = optionalString(
    query.physical_size,
    "physical_size",
  );
  const theme = optionalString(query.theme, "theme");
  const hasQr = optionalString(query.has_qr, "has_qr", 5);
  if (hasQr && hasQr !== "true" && hasQr !== "false") invalid("Bộ lọc mã QR không hợp lệ.");

  if (category) categoryCode(category);

  if (material && !ALLOWED_MATERIALS.includes(material)) {
    invalid("Chất liệu không hợp lệ.");
  }

  if (physicalSize && !ALLOWED_SIZES.includes(physicalSize)) {
    invalid("Kích thước không hợp lệ.");
  }

  if (theme && !ALLOWED_THEMES.includes(theme)) {
    invalid("Chủ đề không hợp lệ.");
  }

  let minPrice;
  let maxPrice;

  if (query.min_price !== undefined && query.min_price !== "") {
    minPrice = Number(query.min_price);
    if (!Number.isSafeInteger(minPrice) || minPrice < 0) {
      invalid("Giá tối thiểu không hợp lệ.");
    }
  }

  if (query.max_price !== undefined && query.max_price !== "") {
    maxPrice = Number(query.max_price);
    if (!Number.isSafeInteger(maxPrice) || maxPrice < 0) {
      invalid("Giá tối đa không hợp lệ.");
    }
  }

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    invalid("Giá tối thiểu không được lớn hơn giá tối đa.");
  }

  const sort = optionalString(query.sort, "sort");

  if (sort && !ALLOWED_SORTS.includes(sort)) {
    invalid("Kiểu sắp xếp không hợp lệ.");
  }

  return {
    search,
    category,
    material,
    physicalSize,
    theme,
    ...(hasQr ? { hasQr: hasQr === "true" } : {}),
    minPrice,
    maxPrice,
    sort: sort || "name_asc",
  };
}

module.exports = { listProducts };
