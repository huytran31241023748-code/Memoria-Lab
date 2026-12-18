// Kiểm thử service chi tiết sản phẩm: ánh xạ dữ liệu model, biến thể, thành phần ảnh, template Studio và lỗi 404.
const test = require("node:test");
const assert = require("node:assert/strict");
const { mock } = require("node:test");

const productModel = require("../src/models/products/product.model");
const variantModel = require("../src/models/products/variant.model");
const productService = require("../src/services/products/detail.service");

// Hàm hỗ trợ chuẩn bị dữ liệu hoặc xác nhận kết quả cho các test phía dưới.
function productRow(productId, studioTemplates) {
  return {
    product_id: productId,
    name: `SP${productId} API`,
    base_price: 89000,
    category_code: "photostrip",
    description: "Sản phẩm từ SQL",
    specs_json: JSON.stringify({ filterAttributes: { materials: [], sizes: [], styles: [] } }),
    detail_description_json: JSON.stringify(["Chi tiết từ SQL"]),
    images_json: "[]",
    components_json: JSON.stringify([{
      component_no: 1,
      name: "Mặt trước",
      physical_size: "5x15cm",
      layout: "strip-3",
      min_photos: 3,
      max_photos: 3,
      has_qr: 0,
    }]),
    studio_templates_json: JSON.stringify(studioTemplates),
  };
}

// Kịch bản "product detail maps SQL studio templates without changing existing fields": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product detail maps SQL studio templates without changing existing fields", async () => {
  const config = {
    source_images: [{ slot_index: 1, file_id: null }],
    image_transforms: [{ slot_index: 1, x: 0, y: 0, width: 10, height: 10 }],
    text_layers: [],
    sticker_layers: [],
    background: { type: "color", value: "#F7EEE8" },
    locked_zones: [],
    qr_zone: null,
  };
  const restoreProduct = mock.method(productModel, "findProductById", async () => productRow(1, [{
    template_id: 5,
    template_code: "TPL-PS-01",
    template_version: 1,
    component_no: 1,
    physical_size: "5x15",
    config_json: JSON.stringify(config),
  }]));
  const restoreVariants = mock.method(variantModel, "findProductVariants", async () => []);

  try {
    const result = await productService.getProduct({ params: { productId: "1" } });

    assert.equal(result.id, 1);
    assert.equal(result.name, "SP1 API");
    assert.equal(result.price, 89000);
    assert.equal(result.photoUploadGroups[0].componentNo, 1);
    assert.equal(result.photoUploadGroups[0].physicalSize, "5x15cm");
    assert.equal(result.photoUploadGroups[0].count, 3);
    assert.deepEqual(result.studioTemplates, [{
      templateId: 5,
      templateCode: "TPL-PS-01",
      templateVersion: 1,
      componentNo: 1,
      physicalSize: "5x15",
      config,
    }]);
  } finally {
    restoreProduct.mock.restore();
    restoreVariants.mock.restore();
  }
});

// Kịch bản "product detail returns an empty studio template list when SQL has no active template link": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product detail returns an empty studio template list when SQL has no active template link", async () => {
  const restoreProduct = mock.method(productModel, "findProductById", async () => productRow(5, []));
  const restoreVariants = mock.method(variantModel, "findProductVariants", async () => []);

  try {
    const result = await productService.getProduct({ params: { productId: "5" } });
    assert.deepEqual(result.studioTemplates, []);
    assert.equal(result.photoUploadGroups[0].componentNo, 1);
    assert.equal(result.photoUploadGroups[0].physicalSize, "5x15cm");
  } finally {
    restoreProduct.mock.restore();
    restoreVariants.mock.restore();
  }
});

// Kịch bản "product detail keeps only the newest active template for each component": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product detail keeps only the newest active template for each component", async () => {
  const restoreProduct = mock.method(productModel, "findProductById", async () => productRow(1, [
    {
      template_id: 5,
      template_code: "TPL-PS-01",
      template_version: 1,
      component_no: 1,
      physical_size: "5x15",
      config_json: "{}",
    },
    {
      template_id: 9,
      template_code: "TPL-PS-01",
      template_version: 2,
      component_no: 1,
      physical_size: "5x15",
      config_json: "{\"latest\":true}",
    },
  ]));
  const restoreVariants = mock.method(variantModel, "findProductVariants", async () => []);

  try {
    const result = await productService.getProduct({ params: { productId: "1" } });
    assert.deepEqual(result.studioTemplates, [{
      templateId: 9,
      templateCode: "TPL-PS-01",
      templateVersion: 2,
      componentNo: 1,
      physicalSize: "5x15",
      config: { latest: true },
    }]);
  } finally {
    restoreProduct.mock.restore();
    restoreVariants.mock.restore();
  }
});
