// Kiểm thử service catalog/chi tiết chuyển đổi dữ liệu SQL thành cấu trúc API cho frontend.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const productModelPath = require.resolve("../src/models/products/product.model");
const variantModelPath = require.resolve("../src/models/products/variant.model");
const catalogServicePath = require.resolve("../src/services/products/catalog.service");
const detailServicePath = require.resolve("../src/services/products/detail.service");

const originalProductModel = require.cache[productModelPath];
const originalVariantModel = require.cache[variantModelPath];
const originalCatalogService = require.cache[catalogServicePath];
const originalDetailService = require.cache[detailServicePath];

const productModel = {
  findProducts: async () => [],
  findProductById: async () => null,
};
const variantModel = {
  findProductVariants: async () => [],
};

require.cache[productModelPath] = {
  id: productModelPath,
  filename: productModelPath,
  loaded: true,
  exports: productModel,
};
require.cache[variantModelPath] = {
  id: variantModelPath,
  filename: variantModelPath,
  loaded: true,
  exports: variantModel,
};

const catalogService = require("../src/services/products/catalog.service");
const detailService = require("../src/services/products/detail.service");

// Kịch bản "catalog service maps SQL rows and preserves filter attributes": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("catalog service maps SQL rows and preserves filter attributes", async () => {
  let receivedFilters;
  productModel.findProducts = async (filters) => {
    receivedFilters = filters;
    return [{
      product_id: 17,
      category_code: "photostrip",
      name: "Photostrip kiểm thử",
      base_price: 89000,
      description: "Mô tả",
      specs_json: JSON.stringify({
        filterAttributes: {
          materials: ["Giấy ảnh bóng"],
          sizes: ["5 × 15 cm"],
          styles: ["Hàn Quốc"],
        },
        "Kích thước / quy cách": "5 × 15 cm",
      }),
      images_json: JSON.stringify([
        { image_path: "/main.webp", role: "main", sort_no: 0 },
        { image_path: "/detail.webp", role: "gallery", sort_no: 1 },
      ]),
      options_json: JSON.stringify([{
        option_code: "envelope", option_label: "Phong bì",
        value_code: "KRAFT", value_label: "Thêm phong bì kraft",
        surcharge: 5000,
      }]),
    }];
  };

  const products = await catalogService.listProducts({
    query: { category: "photostrip", sort: "price_asc" },
  });

  assert.equal(receivedFilters.category, "photostrip");
  assert.equal(products.length, 1);
  assert.equal(products[0].id, 17);
  assert.equal(products[0].price, 89000);
  assert.equal(products[0].image, "/main.webp");
  assert.deepEqual(products[0].gallery, ["/detail.webp"]);
  assert.deepEqual(products[0].filterAttributes.materials, ["Giấy ảnh bóng"]);
  assert.equal(products[0].options[0].optionLabel, "Phong bì");
  assert.equal(products[0].options[0].surcharge, 5000);
});

// Kịch bản "detail service maps options, surcharge and photo components": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("detail service maps options, surcharge and photo components", async () => {
  productModel.findProductById = async ({ productId }) => ({
    product_id: productId,
    category_code: "cards",
    name: "Thiệp kiểm thử",
    base_price: 69000,
    description: "Mô tả thiệp",
    specs_json: JSON.stringify({ filterAttributes: { materials: [], sizes: [], styles: [] } }),
    detail_description_json: JSON.stringify(["Chi tiết một"]),
    images_json: JSON.stringify([{ image_path: "/card.webp", role: "main", sort_no: 0 }]),
    components_json: JSON.stringify([{
      component_no: 1, name: "Ảnh mặt trước", physical_size: "A5",
      layout: "single", min_photos: 1, max_photos: 1, has_qr: false,
    }]),
    studio_templates_json: JSON.stringify([{
      templateId: 105,
      templateCode: "TPL-CD-01",
      templateVersion: 1,
      name: "Thiệp kỷ niệm",
      physicalSize: "A5",
      componentNo: 1,
      config: { source_images: [{ slot_index: 1, file_id: null, filter: "Gốc" }] },
    }]),
  });
  variantModel.findProductVariants = async ({ productId }) => {
    assert.equal(productId, 9);
    return [{
      product_id: 9, option_code: "envelope", option_label: "Phong bì",
      value_code: "KRAFT", value_label: "Thêm phong bì kraft", surcharge: 5000,
    }];
  };

  const product = await detailService.getProduct({ params: { productId: "9" } });

  assert.equal(product.id, 9);
  assert.equal(product.price, 69000);
  assert.deepEqual(product.previewOptions, { "Phong bì": ["Thêm phong bì kraft"] });
  assert.equal(product.options[0].surcharge, 5000);
  assert.equal(product.options[0].optionLabel, "Phong bì");
  assert.equal(product.photoUploadGroups[0].componentNo, 1);
  assert.equal(product.photoUploadGroups[0].physicalSize, "A5");
  assert.equal(product.photoUploadGroups[0].count, 1);
  assert.equal(product.photoUploadGroups[0].maxCount, 1);
  assert.deepEqual(product.studioTemplates, [{
    templateId: 105,
    templateCode: "TPL-CD-01",
    templateVersion: 1,
    name: "Thiệp kỷ niệm",
    physicalSize: "A5",
    componentNo: 1,
    config: { source_images: [{ slot_index: 1, file_id: null, filter: "Gốc" }] },
  }]);
  assert.equal(product.image, "/card.webp");
});

// Kịch bản "detail service returns 404 for a missing product": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("detail service returns 404 for a missing product", async () => {
  productModel.findProductById = async () => null;
  await assert.rejects(
    detailService.getProduct({ params: { productId: "404" } }),
    (error) => error.status === 404 && error.code === "PRODUCT_NOT_FOUND",
  );
});

test.after(() => {
  for (const [file, original] of [
    [productModelPath, originalProductModel],
    [variantModelPath, originalVariantModel],
    [catalogServicePath, originalCatalogService],
    [detailServicePath, originalDetailService],
  ]) {
    if (original) require.cache[file] = original;
    else delete require.cache[file];
  }
});
