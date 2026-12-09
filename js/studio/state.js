export const STUDIO_PRODUCTS = Object.freeze({
  1: { width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-PS-01", layout: "strip" },
  2: { width: 591, height: 1772, physicalSize: "5x15", slots: 4, templateCode: "TPL-PS-02", layout: "strip" },
  3: { width: 1181, height: 1772, physicalSize: "10x15", slots: 4, templateCode: "TPL-PC-01", layout: "grid" },
  4: { width: 1181, height: 1772, physicalSize: "10x15", slots: 1, maxSlots: 4, templateCode: "TPL-FR-01", layout: "grid" },
  5: { width: 1748, height: 2480, physicalSize: "A5", slots: 1, templateCode: "TPL-CD-01", layout: "single" },
  6: { width: 1748, height: 2480, physicalSize: "A5", slots: 4, maxSlots: 8, templateCode: "TPL-SB-01", layout: "grid" },
  7: { width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-QR-01", layout: "qr-strip" },
  8: { width: 591, height: 1772, physicalSize: "5x15", slots: 3, templateCode: "TPL-PS-01", layout: "strip", combo: true },
});

export function createCanvasConfig(productId, { component = "strip", background = "#F7EEE8", slotCount } = {}) {
  const product = STUDIO_PRODUCTS[productId];
  if (!product) throw new RangeError("Sản phẩm Studio không hợp lệ.");
  const isComboFrame = productId === 8 && component === "frame";
  const width = isComboFrame ? 1181 : product.width;
  const height = isComboFrame ? 1772 : product.height;
  const count = isComboFrame ? 1 : Number(slotCount || product.slots);
  const minSlots = isComboFrame ? 1 : product.slots;
  const maxSlots = isComboFrame ? 1 : (product.maxSlots || product.slots);
  if (!Number.isSafeInteger(count) || count < minSlots || count > maxSlots) {
    throw new RangeError(`Số ô ảnh phải từ ${minSlots} đến ${maxSlots}.`);
  }
  const margin = 36;
  const gap = Math.max(18, Math.round(width * 0.035));
  const innerWidth = width - margin * 2;
  let boxes;
  if ((product.layout === "strip" || product.layout === "qr-strip") && !isComboFrame) {
    const qrSpace = productId === 7 ? 330 : 0;
    const availableHeight = height - margin * 2 - gap * (count - 1) - qrSpace;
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
    rotation: 0,
    z_index: index + 1,
  }));
  const qrZone = productId === 7 ? {
    enabled: true,
    x: width - margin - 296,
    y: height - margin - 296,
    width: 296,
    height: 296,
    locked: true,
  } : null;
  return {
    source_images: sourceImages,
    image_transforms: imageTransforms,
    text_layers: [],
    sticker_layers: [],
    background: { type: "color", value: JSON.stringify({ color: background }) },
    locked_zones: [{
      id: "safe-margin",
      x: margin,
      y: margin,
      width: width - margin * 2,
      height: height - margin * 2,
      locked: true,
    }],
    qr_zone: qrZone,
  };
}

export function createStudioState(context = {}) {
  const productId = Number(context.productId || 1);
  const component = context.component || "strip";
  const config = createCanvasConfig(productId, { component, slotCount: context.slotCount });
  const frameStyle = "classic";
  config.background.value = JSON.stringify({ color: "#F7EEE8", frame_style: frameStyle });
  return {
    productId,
    component,
    slotCount: config.source_images.length,
    designId: null,
    versionId: null,
    versionNo: null,
    comboGroupId: null,
    selectedId: null,
    selectedSlot: 1,
    templateCode: STUDIO_PRODUCTS[productId]?.templateCode || null,
    config,
  };
}
