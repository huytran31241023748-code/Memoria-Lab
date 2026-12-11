const PRODUCT_1 = { name: "Photostrip 1×3 – Hàn Quốc", width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-PS-01", layout: "strip" };
const PRODUCT_2 = { name: "Photostrip 1×4 – Vintage", width: 591, height: 1772, physicalSize: "5x15", slots: 4, templateCode: "TPL-PS-02", layout: "strip" };
const PRODUCT_3 = { name: "Postcard 2×2 – Y2K", width: 1772, height: 1181, physicalSize: "10x15", orientation: "landscape", slots: 4, templateCode: "TPL-PC-01", layout: "grid" };
const PRODUCT_5 = { name: "Thiệp kỷ niệm cá nhân hóa", width: 1748, height: 2480, physicalSize: "A5", orientation: "portrait", slots: 1, templateCode: "TPL-CD-01", layout: "single" };
const PRODUCT_4 = { name: "Khung tranh Desktop Custom", width: 1181, height: 1772, physicalSize: "10x15", orientation: "portrait", slots: 1, minSlots: 1, maxSlots: 1, templateCode: null, layout: "fixed", fixedLayout: true };
const PRODUCT_6 = { name: "Scrapbook để bàn", width: 1748, height: 2480, physicalSize: "A5", orientation: "portrait", slots: 3, minSlots: 3, maxSlots: 3, templateCode: null, layout: "fixed", fixedLayout: true };

export const STUDIO_PRODUCTS = Object.freeze({ 1: PRODUCT_1, 2: PRODUCT_2, 3: PRODUCT_3, 4: PRODUCT_4, 5: PRODUCT_5, 6: PRODUCT_6 });
export const STUDIO_PRODUCT_IDS = Object.freeze([1, 2, 3, 4, 5, 6]);
export const CREATIVE_PRODUCT_IDS = Object.freeze([1, 2, 3, 5]);

export function isSupportedStudioProduct(productId) {
  return Number.isSafeInteger(Number(productId)) && Object.hasOwn(STUDIO_PRODUCTS, Number(productId));
}

export function isCreativeMenuProduct(productId) {
  return CREATIVE_PRODUCT_IDS.includes(Number(productId));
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
  const normalizedProductId = Number(productId);
  const product = isSupportedStudioProduct(normalizedProductId) ? STUDIO_PRODUCTS[normalizedProductId] : null;
  if (!product) throw new RangeError("Sản phẩm Studio chưa nằm trong phạm vi hỗ trợ (SP1, SP2, SP3, SP4, SP5, SP6).");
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
  if (product.layout === "strip") {
    const availableHeight = height - margin * 2 - gap * (count - 1);
    const slotHeight = availableHeight / count;
    boxes = Array.from({ length: count }, (_, index) => ({ x: margin, y: margin + index * (slotHeight + gap), width: innerWidth, height: slotHeight }));
  } else if (normalizedProductId === 5) {
    boxes = [{ x: (width - 1400) / 2, y: 280, width: 1400, height: 780 }];
  } else if (product.fixedLayout) {
    boxes = normalizedProductId === 6
      ? [
        { x: width * 0.12, y: height * 0.11, width: width * 0.42, height: height * 0.25 },
        { x: width * 0.49, y: height * 0.29, width: width * 0.40, height: height * 0.25 },
        { x: width * 0.14, y: height * 0.48, width: width * 0.42, height: height * 0.25 },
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
  const scrapbookRotations = [-4, 4, -3];
  const imageTransforms = boxes.map((box, index) => ({ slot_index: index + 1, ...box, crop: { x: 0, y: 0, width: 1, height: 1 }, rotation: normalizedProductId === 6 ? scrapbookRotations[index] : 0, z_index: index + 1 }));
  return {
    source_images: sourceImages,
    image_transforms: imageTransforms,
    text_layers: [],
    sticker_layers: [],
    background: { type: "color", value: product.fixedLayout ? "#F7F3EF" : background },
    locked_zones: [{ id: "safe-margin", x: margin, y: margin, width: width - margin * 2, height: height - margin * 2, locked: true }],
    qr_zone: null,
  };
}

export function createStudioState(context = {}) {
  const productId = Number(context.productId ?? STUDIO_PRODUCT_IDS[0]);
  const config = createCanvasConfig(productId, { slotCount: context.slotCount });
  return { productId, slotCount: config.source_images.length, designId: null, versionId: null, versionNo: null, comboGroupId: context.comboGroupId ?? null, dirty: false, selectedId: null, selectedSlot: 1, templateCode: STUDIO_PRODUCTS[productId]?.templateCode || null, fixedLayout: Boolean(STUDIO_PRODUCTS[productId]?.fixedLayout), config };
}
