const PRODUCT_1 = { name: "Photostrip 1×3 – Hàn Quốc", width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-PS-01", layout: "strip" };
const PRODUCT_2 = { name: "Photostrip 1×4 – Vintage", width: 591, height: 1772, physicalSize: "5x15", slots: 4, templateCode: "TPL-PS-02", layout: "strip" };
const PRODUCT_3 = { name: "Postcard 2×2 – Y2K", width: 1772, height: 1181, physicalSize: "10x15", orientation: "landscape", slots: 4, templateCode: "TPL-PC-01", layout: "grid" };
const PRODUCT_5 = { name: "Thiệp kỷ niệm cá nhân hóa", width: 1748, height: 2480, physicalSize: "A5", orientation: "portrait", slots: 1, templateCode: "TPL-CD-01", layout: "single" };
const PRODUCT_4 = { name: "Khung tranh Desktop Custom", width: 1181, height: 1772, physicalSize: "10x15", orientation: "portrait", slots: 1, minSlots: 1, maxSlots: 1, templateCode: null, layout: "fixed", fixedLayout: true };
const PRODUCT_6 = { name: "Scrapbook để bàn", width: 1748, height: 2480, physicalSize: "A5", orientation: "portrait", slots: 3, minSlots: 3, maxSlots: 3, templateCode: null, layout: "fixed", fixedLayout: true };
const PRODUCT_7 = { name: "Dải ảnh + QR Digital Keepsake", width: 591, height: 1772, physicalSize: "5x15", orientation: "portrait", slots: 3, minSlots: 3, maxSlots: 3, templateCode: null, layout: "qr-strip", fixedLayout: true };
const PRODUCT_8 = {
  name: "Set quà combo Photostrip + Frame", width: 1852, height: 1772, physicalSize: "combo", physicalSizeLabel: "5 × 15 cm + 10 × 15 cm", orientation: "landscape", slots: 4,
  minSlots: 4, maxSlots: 4, templateCode: null, layout: "combo", fixedLayout: true,
  componentSlots: [
    { label: "Dải ảnh", start: 1, count: 3 },
    { label: "Ảnh trong khung", start: 4, count: 1 },
  ],
};

export const STUDIO_PRODUCTS = Object.freeze({ 1: PRODUCT_1, 2: PRODUCT_2, 3: PRODUCT_3, 4: PRODUCT_4, 5: PRODUCT_5, 6: PRODUCT_6, 7: PRODUCT_7, 8: PRODUCT_8 });
export const STUDIO_PRODUCT_IDS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
export const CREATIVE_PRODUCT_IDS = Object.freeze([1, 2, 3, 5]);

export function normalizeStudioProductId(productId) {
  const value = String(productId ?? "").trim();
  const match = value.match(/^sp?(\d+)$/i);
  return match ? Number(match[1]) : Number(productId);
}

export function isSupportedStudioProduct(productId) {
  const normalizedProductId = normalizeStudioProductId(productId);
  return Number.isSafeInteger(normalizedProductId) && Object.hasOwn(STUDIO_PRODUCTS, normalizedProductId);
}

export function isCreativeMenuProduct(productId) {
  return CREATIVE_PRODUCT_IDS.includes(Number(productId));
}

export function isStudioUploadSource(source) {
  const normalized = String(source ?? "").trim().toLowerCase().replaceAll("_", "").replaceAll("-", "");
  return ["upload", "productdetail", "productdetailupload"].includes(normalized);
}

export function createFixedLayoutSlots(width, height, count, { margin = 48, gap = 28 } = {}) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 8) throw new RangeError("Số ô ảnh không hợp lệ.");
  const columns = count === 1 ? 1 : 2;
  const rows = Math.ceil(count / columns);
  const innerWidth = width - margin * 2;
  const boxWidth = (innerWidth - gap * (columns - 1)) / columns;
  const boxHeight = (height - margin * 2 - gap * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, index) => ({
    x: margin + (index % columns) * (boxWidth + gap),
    y: margin + Math.floor(index / columns) * (boxHeight + gap),
    width: boxWidth,
    height: boxHeight,
  }));
}

export function createCanvasConfig(productId, { background = "#F7EEE8", slotCount } = {}) {
  const normalizedProductId = normalizeStudioProductId(productId);
  const product = isSupportedStudioProduct(normalizedProductId) ? STUDIO_PRODUCTS[normalizedProductId] : null;
  if (!product) throw new RangeError("Sản phẩm Studio chưa nằm trong phạm vi hỗ trợ (SP1, SP2, SP3, SP4, SP5, SP6, SP7, SP8).");
  const width = product.width;
  const height = product.height;
  const count = Number(slotCount ?? product.slots);
  const minSlots = product.minSlots ?? product.slots;
  const maxSlots = product.maxSlots ?? product.slots;
  if (!Number.isSafeInteger(count) || count < minSlots || count > maxSlots) {
    throw new RangeError(`Số ô ảnh phải từ ${minSlots} đến ${maxSlots}.`);
  }
  const margin = product.fixedLayout ? 48 : 36;
  const gap = Math.max(18, Math.round(width * 0.035));
  const innerWidth = width - margin * 2;
  let boxes;
  if (normalizedProductId === 7) {
    boxes = [
      { x: 36, y: 36, width: 519, height: 430 },
      { x: 36, y: 484, width: 519, height: 430 },
      { x: 36, y: 932, width: 519, height: 430 },
    ];
  } else if (normalizedProductId === 8) {
    boxes = [
      { x: 36, y: 36, width: 519, height: 554.66 },
      { x: 36, y: 627.67, width: 519, height: 554.66 },
      { x: 36, y: 1219.33, width: 519, height: 516.67 },
      { x: 720, y: 252, width: 1080, height: 1120 },
    ];
  } else if (product.layout === "strip") {
    const availableHeight = height - margin * 2 - gap * (count - 1);
    const slotHeight = availableHeight / count;
    boxes = Array.from({ length: count }, (_, index) => ({ x: margin, y: margin + index * (slotHeight + gap), width: innerWidth, height: slotHeight }));
  } else if (normalizedProductId === 5) {
    boxes = [{ x: (width - 1400) / 2, y: 280, width: 1400, height: 780 }];
  } else if (product.fixedLayout) {
    boxes = normalizedProductId === 6
      ? [
        // Measured from images/sp6-scrapbook-bg.png (792×1134), inside the
        // three printed photo mats; values are scaled to the A5 canvas.
        { x: 110, y: 245, width: 960, height: 577 },
        { x: 728, y: 848, width: 912, height: 547 },
        { x: 115, y: 1520, width: 942, height: 598 },
      ]
      : createFixedLayoutSlots(width, height, count, { margin, gap });
  } else if (count === 1) {
    boxes = [{ x: margin, y: margin, width: innerWidth, height: height - margin * 2 }];
  } else {
    const columns = count === 4 ? 2 : Math.min(2, count);
    const rows = Math.ceil(count / columns);
    const boxWidth = (innerWidth - gap * (columns - 1)) / columns;
    const boxHeight = (height - margin * 2 - gap * (rows - 1)) / rows;
    boxes = Array.from({ length: count }, (_, index) => ({ x: margin + (index % columns) * (boxWidth + gap), y: margin + Math.floor(index / columns) * (boxHeight + gap), width: boxWidth, height: boxHeight }));
  }
  const sourceImages = boxes.map((_, index) => ({ slot_index: index + 1, file_id: null, filter: "Gốc" }));
  const scrapbookRotations = [-3.7, 3.0, -1.7];
  const imageTransforms = boxes.map((box, index) => ({ slot_index: index + 1, ...box, crop: { x: 0, y: 0, width: 1, height: 1 }, rotation: normalizedProductId === 6 ? scrapbookRotations[index] : 0, z_index: index + 1 }));
  return {
    source_images: sourceImages,
    image_transforms: imageTransforms,
    text_layers: [],
    sticker_layers: [],
    background: { type: "color", value: product.fixedLayout ? "#F7F3EF" : background },
    locked_zones: [{ id: "safe-margin", x: margin, y: margin, width: width - margin * 2, height: height - margin * 2, locked: true }],
    qr_zone: normalizedProductId === 7
      ? { enabled: true, locked: true, x: 72, y: 1480, width: 447, height: 220 }
      : null,
  };
}

export function createStudioState(context = {}) {
  const productId = normalizeStudioProductId(context.productId ?? STUDIO_PRODUCT_IDS[0]);
  const config = createCanvasConfig(productId, { slotCount: context.slotCount });
  return { productId, slotCount: config.source_images.length, designId: null, versionId: null, versionNo: null, comboGroupId: context.comboGroupId ?? null, dirty: false, selectedId: null, selectedSlot: 1, templateCode: STUDIO_PRODUCTS[productId]?.templateCode || null, fixedLayout: Boolean(STUDIO_PRODUCTS[productId]?.fixedLayout), config };
}
