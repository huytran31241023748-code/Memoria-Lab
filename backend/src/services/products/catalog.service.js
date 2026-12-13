const { listProducts: validateListProducts } = require("../../validators/products/catalog.validator");
const productModel = require("../../models/products/product.model");
const { productPriceView } = require("./price.service");

// Kim Anh: danh sách, tìm kiếm, lọc và sắp xếp sản phẩm.

function parseJson(value, fallback) {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function mapProduct(row) {
  const specs = parseJson(row.specs_json, {});
  const images = parseJson(row.images_json, []);
  const optionRows = parseJson(row.options_json, []);

  const mainImage = images.find((image) => image.role === "main");

  const gallery = images
    .filter((image) => image.role === "gallery")
    .sort((a, b) => a.sort_no - b.sort_no)
    .map((image) => image.image_path);

  return {
    id: row.product_id,
    name: row.name,
    ...productPriceView(row),
    category: row.category_code,
    categoryName: row.category_name,
    description: row.description,
    image: mainImage?.image_path || "",
    gallery,
    filterAttributes: specs.filterAttributes || {
      materials: [],
      sizes: [],
      styles: [],
    },
    specs,
    options: optionRows.map((option) => ({
      code: option.value_code,
      group: option.option_code,
      optionLabel: option.option_label,
      label: option.value_label,
      surcharge: Number(option.surcharge),
    })),
  };
}

async function listProducts(command) {
  const filters = validateListProducts(command);
  const rows = await productModel.findProducts(filters);

  return rows.map(mapProduct);
}

module.exports = { listProducts };
