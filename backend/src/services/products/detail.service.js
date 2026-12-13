const { AppError } = require("../../utils/app-error");
const { getProduct: validateGetProduct } = require("../../validators/products/detail.validator");
const productModel = require("../../models/products/product.model");
const variantModel = require("../../models/products/variant.model");

// Kim Anh: chi tiết sản phẩm, nhóm tải ảnh, lựa chọn và phụ thu.

function parseJson(value, fallback) {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function mapProduct(row, variants) {
  const specs = parseJson(row.specs_json, {});
  const detailDescription = parseJson(row.detail_description_json, []);
  const images = parseJson(row.images_json, []);
  const components = parseJson(row.components_json, []);
  const studioTemplatesByComponent = new Map();
  for (const template of parseJson(row.studio_templates_json, [])) {
    const mapped = {
      templateId: template.template_id,
      templateCode: template.template_code,
      templateVersion: template.template_version,
      componentNo: template.component_no,
      physicalSize: template.physical_size,
      config: parseJson(template.config_json, null),
    };
    const current = studioTemplatesByComponent.get(mapped.componentNo);
    if (!current
      || Number(mapped.templateVersion) > Number(current.templateVersion)
      || (Number(mapped.templateVersion) === Number(current.templateVersion)
        && Number(mapped.templateId) > Number(current.templateId))) {
      studioTemplatesByComponent.set(mapped.componentNo, mapped);
    }
  }
  const studioTemplates = [...studioTemplatesByComponent.values()]
    .sort((a, b) => Number(a.componentNo) - Number(b.componentNo));

  const mainImage = images.find((image) => image.role === "main");

  const gallery = images
    .filter((image) => image.role === "gallery")
    .sort((a, b) => a.sort_no - b.sort_no)
    .map((image) => image.image_path);

  const previewOptions = {};
  const options = variants.map((variant) => {
    if (!previewOptions[variant.option_label]) {
      previewOptions[variant.option_label] = [];
    }

    previewOptions[variant.option_label].push(variant.value_label);

    return {
      code: variant.value_code,
      group: variant.option_code,
      optionLabel: variant.option_label,
      label: variant.value_label,
      surcharge: Number(variant.surcharge),
    };
  });

  const photoUploadGroups = components.map((component) => ({
    componentNo: component.component_no,
    label: component.name,
    physicalSize: component.physical_size,
    count: component.min_photos,
    layout: component.layout,
    allowMore: component.max_photos > component.min_photos,
    maxCount: component.max_photos,
    hasQr: Boolean(component.has_qr),
  }));

  return {
    id: row.product_id,
    name: row.name,
    price: Number(row.base_price),
    category: row.category_code,
    description: row.description,
    image: mainImage?.image_path || "",
    gallery,
    filterAttributes: specs.filterAttributes || {
      materials: [],
      sizes: [],
      styles: [],
    },
    previewOptions,
    options,
    photoUploadGroups,
    studioTemplates,
    specs,
    detailDescription,
  };
}

async function getProduct(command) {
  const { productId } = validateGetProduct(command);

  const row = await productModel.findProductById({ productId });

  if (!row) {
    throw new AppError(404, "PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
  }

  const variants = await variantModel.findProductVariants({ productId });

  return mapProduct(row, variants);
}

module.exports = { getProduct };
