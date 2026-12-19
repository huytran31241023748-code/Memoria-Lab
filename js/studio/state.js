// Kích thước in, số ô và cờ bố cục mà canvas dùng cho từng sản phẩm Studio.
export const STUDIO_PRODUCTS = Object.freeze({
  1: { name: "Photostrip 1×3 – Hàn Quốc", width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-PS-01", layout: "strip" },
  2: { name: "Photostrip 1×4 – Vintage", width: 591, height: 1772, physicalSize: "5x15", slots: 4, templateCode: "TPL-PS-02", layout: "strip" },
  3: { name: "Postcard 2×2 – Y2K", width: 1181, height: 1772, physicalSize: "10x15", slots: 4, templateCode: "TPL-PC-01", layout: "grid" },
  4: { name: "Khung tranh Desktop Custom", width: 1181, height: 1772, physicalSize: "10x15", slots: 1, templateCode: "TPL-FR-01", layout: "single", fixedLayout: true },
  5: { name: "Thiệp kỷ niệm cá nhân hóa", width: 1748, height: 2480, physicalSize: "A5", slots: 1, templateCode: "TPL-CD-01", layout: "single" },
  6: { name: "Scrapbook để bàn", width: 1748, height: 2480, physicalSize: "A5", slots: 3, templateCode: "TPL-SB-01", layout: "scrapbook", fixedLayout: true, backgroundImage: "images/sp6-scrapbook-bg.png" },
  7: { name: "Dải ảnh + QR Digital Keepsake", width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-QR-01", layout: "strip", fixedLayout: true, qr: true },
  8: { name: "Set quà combo Photostrip + Frame", width: 2362, height: 1772, physicalSize: "combo", slots: 4, templateCode: "TPL-CB-01", layout: "combo", fixedLayout: true, combo: true },
});

export const STUDIO_PRODUCT_IDS = Object.freeze(Object.keys(STUDIO_PRODUCTS).map(Number));

// Kiểm tra đủ các phần của cấu hình template trước khi tạo bản sao độc lập.
function cloneTemplateConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Studio template config must be an object.");
  }
  if (!Array.isArray(config.source_images) || !Array.isArray(config.image_transforms)
    || !Array.isArray(config.text_layers) || !Array.isArray(config.sticker_layers)
    || !Array.isArray(config.locked_zones) || !config.background
    || !Object.hasOwn(config, "qr_zone")) {
    throw new TypeError("Studio template config is incomplete.");
  }
  return structuredClone(config);
}

// Chuẩn hóa cách ghi kích thước để đối chiếu giá trị từ các nguồn API.
export function normalizePhysicalSize(value) {
  return String(value || "").toLowerCase().replace(/×/g, "x").replace(/\s/g, "").replace(/cm$/, "");
}

// Ghép sản phẩm API với template và nhóm tải ảnh sau khi kiểm tra khớp cấu trúc.
export function mapStudioApiProduct(productId, apiProduct) {
  const normalizedProductId = Number(productId);
  const baseProduct = STUDIO_PRODUCTS[normalizedProductId];
  if (!baseProduct || Number(apiProduct?.id) !== normalizedProductId) {
    throw new RangeError("Studio product is not supported by the API contract.");
  }
  const components = (baseProduct.combo ? [1, 2] : [1]).map((componentNo) => {
    const component = apiProduct.photoUploadGroups?.find((item) => Number(item?.componentNo) === componentNo);
    const template = apiProduct.studioTemplates?.find((item) => Number(item?.componentNo) === componentNo);
    if (!component || !template) {
      throw new Error(`No Studio template is available for product ${normalizedProductId}, component ${componentNo}.`);
    }
    const config = cloneTemplateConfig(template.config);
    const slots = Number(component.count);
    const expectedComboSlots = componentNo === 1 ? 3 : 1;
    if (!Number.isSafeInteger(slots) || slots < 1 || (baseProduct.combo && slots !== expectedComboSlots)
      || config.source_images.length !== slots || config.image_transforms.length !== slots
      || !Number.isSafeInteger(Number(template.templateId)) || Number(template.templateId) <= 0
      || !template.templateCode
      || normalizePhysicalSize(template.physicalSize) !== normalizePhysicalSize(component.physicalSize)) {
      throw new Error(`Studio template does not match product ${normalizedProductId}, component ${componentNo}.`);
    }
    return {
      componentNo,
      physicalSize: component.physicalSize,
      slots,
      layout: component.layout,
      templateId: Number(template.templateId),
      templateCode: template.templateCode,
      templateVersion: Number(template.templateVersion),
      templateConfig: config,
    };
  });
  const product = { ...baseProduct, id: normalizedProductId, name: apiProduct.name, price: Number(apiProduct.price) };
  if (baseProduct.combo) return { ...product, components };
  const { layout, ...template } = components[0];
  return { ...product, ...template, layout: layout || product.layout };
}

export function isSupportedStudioProduct(productId) {
  return Number.isSafeInteger(Number(productId)) && Object.hasOwn(STUDIO_PRODUCTS, Number(productId));
}

// Tạo cấu hình canvas ban đầu cùng vị trí ô ảnh riêng cho từng bố cục sản phẩm.
export function createCanvasConfig(productId, { background = "#F7EEE8", slotCount } = {}) {
  const normalizedProductId = Number(productId);
  const product = isSupportedStudioProduct(normalizedProductId) ? STUDIO_PRODUCTS[normalizedProductId] : null;
  if (!product) throw new RangeError("Sản phẩm Studio chưa nằm trong phạm vi hỗ trợ (SP1–SP8).");
  const width = product.width;
  const height = product.height;
  const count = Number(slotCount ?? product.slots);
  const minSlots = product.slots;
  const maxSlots = product.slots;
  if (!Number.isSafeInteger(count) || count < minSlots || count > maxSlots) {
    throw new RangeError(`Số ô ảnh phải từ ${minSlots} đến ${maxSlots}.`);
  }
  const margin = product.fixedLayout ? 0 : 36;
  const gap = Math.max(18, Math.round(width * 0.035));
  const innerWidth = width - margin * 2;
  let boxes;
  if (normalizedProductId === 6) {
    boxes = [
      { x: 74, y: 176, width: 1010, height: 700, rotation: -2.2 },
      { x: 746, y: 1000, width: 1010, height: 700, rotation: 2.2 },
      { x: 72, y: 1748, width: 1010, height: 700, rotation: -1.8 },
    ];
  } else if (normalizedProductId === 7) {
    boxes = [
      { x: 36, y: 36, width: 519, height: 420 },
      { x: 36, y: 474, width: 519, height: 420 },
      { x: 36, y: 912, width: 519, height: 420 },
    ];
  } else if (normalizedProductId === 8) {
    boxes = [
      { x: 36, y: 36, width: 520, height: 520 },
      { x: 36, y: 626, width: 520, height: 520 },
      { x: 36, y: 1216, width: 520, height: 520 },
      { x: 700, y: 180, width: 1600, height: 1412 },
    ];
  } else if (product.layout === "strip") {
    const availableHeight = height - margin * 2 - gap * (count - 1);
    const slotHeight = availableHeight / count;
    boxes = Array.from({ length: count }, (_, index) => ({
      x: margin,
      y: margin + index * (slotHeight + gap),
      width: innerWidth,
      height: slotHeight,
    }));
  } else if (count === 1) {
    boxes = [{ x: margin, y: margin, width: innerWidth, height: height - margin * 2 }];
  } else {
    const columns = count === 4 ? 2 : Math.min(2, count);
    const rows = Math.ceil(count / columns);
    const boxWidth = (innerWidth - gap * (columns - 1)) / columns;
    const boxHeight = (height - margin * 2 - gap * (rows - 1)) / rows;
    boxes = Array.from({ length: count }, (_, index) => ({
      x: margin + (index % columns) * (boxWidth + gap),
      y: margin + Math.floor(index / columns) * (boxHeight + gap),
      width: boxWidth,
      height: boxHeight,
    }));
  }
  const sourceImages = boxes.map((_, index) => ({ slot_index: index + 1, file_id: null, filter: "Gốc" }));
  const imageTransforms = boxes.map((box, index) => ({
    slot_index: index + 1,
    ...box,
    crop: { x: 0, y: 0, width: 1, height: 1 },
    rotation: box.rotation || 0,
    z_index: index + 1,
  }));
  return {
    source_images: sourceImages,
    image_transforms: imageTransforms,
    text_layers: [],
    sticker_layers: [],
    background: { type: "color", value: background },
    locked_zones: [{
      id: "safe-margin",
      x: margin,
      y: margin,
      width: width - margin * 2,
      height: height - margin * 2,
      locked: true,
    }],
    qr_zone: product.qr ? { enabled: true, x: 36, y: 1400, width: 519, height: 300, locked: true } : null,
  };
}

// Khởi tạo trạng thái biên tập từ template đã cung cấp hoặc cấu hình mặc định.
export function createStudioState(context = {}) {
  const productId = Number(context.productId ?? STUDIO_PRODUCT_IDS[0]);
  const product = context.product || STUDIO_PRODUCTS[productId];
  const config = context.templateConfig
    ? structuredClone(context.templateConfig)
    : createCanvasConfig(productId, { slotCount: context.slotCount });
  return {
    productId,
    slotCount: config.source_images.length,
    designId: null,
    versionId: null,
    versionNo: null,
    comboGroupId: null,
    comboComponents: null,
    dirty: false,
    selectedId: null,
    selectedSlot: 1,
    templateId: Number.isSafeInteger(context.templateId) ? context.templateId : null,
    templateVersion: Number.isSafeInteger(context.templateVersion) ? context.templateVersion : null,
    templateCode: product?.templateCode || null,
    config,
  };
}

// Quy đổi vị trí/kích thước ảnh giữa hai vùng slot, giữ crop và góc xoay.
export function mapStudioImageTransform(image, from, to, { inverse = false } = {}) {
  const scale = inverse
    ? 1 / Math.max(from.width / to.width, from.height / to.height)
    : Math.max(to.width / from.width, to.height / from.height);
  return {
    ...to,
    x: to.x + (image.x - from.x) * scale + (to.width - from.width * scale) / 2,
    y: to.y + (image.y - from.y) * scale + (to.height - from.height * scale) / 2,
    width: image.width * scale,
    height: image.height * scale,
    rotation: image.rotation,
    crop: { ...image.crop },
  };
}
