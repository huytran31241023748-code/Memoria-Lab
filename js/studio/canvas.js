import { getStudioSticker, getStudioStickerByMarker } from "./sticker-catalog.js";

function konva() {
  if (!globalThis.Konva) throw new Error("Không tải được thư viện Konva. Vui lòng tải lại trang.");
  return globalThis.Konva;
}

function parseBackground(background) {
  try {
    const value = JSON.parse(background?.value);
    if (typeof value?.color === "string") return {
      color: value.color,
      frameStyle: value.frame_style || "classic",
    };
  } catch {}
  return { color: background?.value || "#F7EEE8", frameStyle: "classic" };
}

export function clampCoverPosition(position, parentPosition, slotWidth, slotHeight, imageWidth, imageHeight) {
  const minX = slotWidth - imageWidth;
  const minY = slotHeight - imageHeight;
  return {
    x: parentPosition.x + Math.min(0, Math.max(minX, position.x - parentPosition.x)),
    y: parentPosition.y + Math.min(0, Math.max(minY, position.y - parentPosition.y)),
  };
}

function getCoverGeometry(image, slotWidth, slotHeight) {
  const ratio = image.naturalWidth / image.naturalHeight;
  const width = Math.max(slotWidth, slotHeight * ratio);
  const height = Math.max(slotHeight, slotWidth / ratio);
  return {
    width,
    height,
    crop: { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight },
  };
}

export function getStudioDisplayScale(width, height, availableWidth, availableHeight = 520) {
  if (![width, height, availableWidth, availableHeight].every(Number.isFinite)
    || width <= 0 || height <= 0 || availableWidth <= 0 || availableHeight <= 0) {
    throw new RangeError("Kích thước canvas Studio không hợp lệ.");
  }
  return Math.min(availableWidth / width, availableHeight / height);
}

function filterCachePixelRatio() {
  return Math.max(2, globalThis.window?.devicePixelRatio || 2);
}

function getImageFilter(filter, K) {
  if (filter === "Trắng đen") return [K.Filters.Grayscale];
  if (filter === "Nâu đỏ" || filter === "Vintage") return [K.Filters.Sepia];
  if (filter === "Ấm") return [K.Filters.Brighten];
  return [];
}

async function mountStudioCanvasInternal({
  container,
  product,
  config,
  request,
  onChange = () => {},
  onSelectionChange = () => {},
  onImageLoadError = () => {},
}) {
  const K = konva();
  const host = typeof container === "string" ? document.getElementById(container) : container;
  if (!host) throw new Error("Không tìm thấy vùng canvas Studio.");
  host.replaceChildren();
  const width = product.width;
  const height = product.height;
  const availableWidth = Math.max(220, host.clientWidth || 420);
  const availableHeight = 520;
  const displayScale = getStudioDisplayScale(width, height, availableWidth, availableHeight);
  const initialSlotBounds = new Map(config.image_transforms.map((item) => [item.slot_index, {
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
  }]));
  const stage = new K.Stage({
    container: host,
    width: Math.round(width * displayScale),
    height: Math.round(height * displayScale),
  });
  const backgroundLayer = new K.Layer({ listening: false });
  const frameLayer = new K.Layer({ listening: false });
  const contentLayer = new K.Layer();
  const guideLayer = new K.Layer({ listening: false });
  const transformerLayer = new K.Layer();
  stage.add(backgroundLayer, frameLayer, contentLayer, guideLayer, transformerLayer);
  const transformer = new K.Transformer({
    rotateEnabled: true,
    keepRatio: true,
    flipEnabled: false,
    boundBoxFunc: (oldBox, newBox) => {
      if (newBox.width < 18 * displayScale || newBox.height < 18 * displayScale) return oldBox;
      const selected = transformer.nodes()[0];
      if (selected?.getAttr("studioType") === "image") {
        const slot = selected.getParent();
        if (newBox.width < slot.width() || newBox.height < slot.height()) return oldBox;
      }
      return newBox;
    },
    anchorSize: 8,
    borderStroke: "#8C4A60",
    anchorStroke: "#8C4A60",
    anchorFill: "#fff",
    padding: 3,
    enabledAnchors: ["top-left", "top-right", "bottom-left", "bottom-right"],
  });
  transformerLayer.add(transformer);
  let currentConfig = structuredClone(config);
  let selectedId = null;
  let frameStyle = parseBackground(currentConfig.background).frameStyle;
  let destroyed = false;
  const localImageSources = new Map();

  function scaledRect(x, y, w, h) {
    return { x: x * displayScale, y: y * displayScale, width: w * displayScale, height: h * displayScale };
  }

  function emitChange() {
    if (!destroyed) onChange(getConfig());
  }

  function choose(node) {
    if (!node || !node.hasName("studio-editable")) {
      selectedId = null;
      transformer.nodes([]);
      onSelectionChange(null);
      transformerLayer.batchDraw();
      return;
    }
    selectedId = node.id();
    transformer.nodes([node]);
    transformer.rotateEnabled(node.getAttr("studioType") !== "image");
    transformer.show();
    onSelectionChange(selectedId);
    transformerLayer.batchDraw();
    contentLayer.batchDraw();
  }

  function updateAfterTransform(node) {
    if (node.getAttr("studioType") === "text") {
      const fontSize = node.fontSize() * node.scaleY();
      node.fontSize(Math.max(8, fontSize));
      node.scale({ x: 1, y: 1 });
    } else if (node.getAttr("studioType") === "sticker") {
      node.width(node.width() * node.scaleX());
      node.height(node.height() * node.scaleY());
      node.scale({ x: 1, y: 1 });
    }
    emitChange();
  }

  function registerEditable(node, { draggable = true, layer = contentLayer, onTransformEnd = updateAfterTransform } = {}) {
    node.name("studio-editable");
    node.draggable(draggable);
    node.on("click tap", (event) => {
      event.cancelBubble = true;
      choose(node);
    });
    node.on("dragstart", () => choose(node));
    node.on("dragend", emitChange);
    node.on("transformend", () => onTransformEnd(node));
    layer.add(node);
  }

  function createSlotGroup(source) {
    const bounds = initialSlotBounds.get(source.slot_index);
    if (!bounds) throw new Error(`Thiếu khung cắt cho ô ảnh ${source.slot_index}.`);
    const id = `image-slot-group-${source.slot_index}`;
    const existing = contentLayer.findOne(`#${id}`);
    if (existing) {
      existing.destroyChildren();
      existing.setAttrs({
        ...scaledRect(bounds.x, bounds.y, bounds.width, bounds.height),
        clipX: 0,
        clipY: 0,
        clipWidth: bounds.width * displayScale,
        clipHeight: bounds.height * displayScale,
      });
      existing.id(id);
      existing.setAttr("studioType", "image-slot");
      existing.setAttr("slotIndex", source.slot_index);
      existing.draggable(false);
      existing.rotation(0);
      return existing;
    }
    const geometry = scaledRect(bounds.x, bounds.y, bounds.width, bounds.height);
    const group = new K.Group({
      ...geometry,
      clipX: 0,
      clipY: 0,
      clipWidth: geometry.width,
      clipHeight: geometry.height,
      clipFunc(context) {
        context.beginPath();
        context.rect(0, 0, geometry.width, geometry.height);
        context.closePath();
      },
      id,
      studioType: "image-slot",
      slotIndex: source.slot_index,
      draggable: false,
      listening: true,
    });
    contentLayer.add(group);
    return group;
  }

  function addSlotBacking(slotGroup, slotIndex) {
    slotGroup.add(new K.Rect({
      x: 0,
      y: 0,
      width: slotGroup.width(),
      height: slotGroup.height(),
      fill: "#f1e9e6",
      stroke: "#d8c1be",
      strokeWidth: Math.max(1, displayScale),
      listening: false,
      id: `slot-backing-${slotIndex}`,
    }));
  }

  function addImagePlaceholder(source) {
    const slotGroup = createSlotGroup(source);
    addSlotBacking(slotGroup, source.slot_index);
    slotGroup.add(new K.Text({
      x: 0,
      y: Math.max(0, slotGroup.height() / 2 - 9 * displayScale),
      width: slotGroup.width(),
      align: "center",
      text: `Ảnh ${source.slot_index} · Chọn ô rồi tải ảnh`,
      fontFamily: "Poppins, Arial",
      fontSize: Math.max(9, 12 * displayScale),
      fill: "#8c7775",
      listening: false,
    }));
    return slotGroup;
  }

  async function resolveImage(fileId) {
    if (!request) throw new Error("Không có kết nối API để mở ảnh riêng tư.");
    const response = await request(`uploads/${fileId}`, { cache: "no-store" });
    if (typeof response?.data?.url !== "string") throw new Error(`Không lấy được đường dẫn ảnh ${fileId}.`);
    const image = new Image();
    image.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Không tải được ảnh từ kho riêng tư."));
      image.src = response.data.url;
    });
    return image;
  }

  async function addSourceImage(source, transform) {
    let image;
    try {
      image = await resolveImage(source.file_id);
    } catch (error) {
      const localSource = localImageSources.get(source.slot_index);
      if (localSource) image = await loadImage(localSource);
      else {
        addImagePlaceholder(source);
        onImageLoadError(error);
        return false;
      }
    }
    return addImageNode(source, transform, image);
  }

  function loadImage(source) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    return new Promise((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Không thể đọc ảnh đã chọn."));
      image.src = source;
    });
  }

  function addImageNode(source, transform, image) {
    const bounds = initialSlotBounds.get(source.slot_index);
    const slotGroup = createSlotGroup(source);
    addSlotBacking(slotGroup, source.slot_index);
    const isInitialCover = transform.crop.width <= 1;
    const minScale = Math.max(
      slotGroup.width() / (transform.width * displayScale),
      slotGroup.height() / (transform.height * displayScale),
      1,
    );
    const cover = isInitialCover
      ? getCoverGeometry(image, slotGroup.width(), slotGroup.height())
      : {
        width: transform.width * displayScale * minScale,
        height: transform.height * displayScale * minScale,
        crop: transform.crop,
      };
    const imageWidth = cover.width / displayScale;
    const imageHeight = cover.height / displayScale;
    const minX = bounds.x + bounds.width - imageWidth;
    const minY = bounds.y + bounds.height - imageHeight;
    transform.width = imageWidth;
    transform.height = imageHeight;
    transform.x = isInitialCover
      ? bounds.x + (bounds.width - imageWidth) / 2
      : Math.min(bounds.x, Math.max(minX, transform.x));
    transform.y = isInitialCover
      ? bounds.y + (bounds.height - imageHeight) / 2
      : Math.min(bounds.y, Math.max(minY, transform.y));
    if (isInitialCover) transform.crop = cover.crop;
    const nodeGeometry = scaledRect(
      transform.x - bounds.x,
      transform.y - bounds.y,
      cover.width / displayScale,
      cover.height / displayScale,
    );
    const frame = {
      classic: "#d8c1be",
      "luxe-christmas": "#a73545",
      "midnight-snow": "#26385f",
      "pastel-y2k": "#df88aa",
    }[frameStyle] || "#d8c1be";
    const node = new K.Image({
      ...nodeGeometry,
      image,
      crop: cover.crop,
      rotation: transform.rotation || 0,
      id: `image-slot-${source.slot_index}`,
      stroke: frame,
      strokeWidth: 1,
      filters: getImageFilter(source.filter, K),
      dragBoundFunc(position) {
        const parentPosition = slotGroup.absolutePosition();
        const imageWidth = node.width() * node.scaleX();
        const imageHeight = node.height() * node.scaleY();
        return clampCoverPosition(position, parentPosition, slotGroup.width(), slotGroup.height(), imageWidth, imageHeight);
      },
    });
    if (source.filter === "Ấm") node.brightness(0.12);
    if (source.filter !== "Gốc") node.cache({ pixelRatio: filterCachePixelRatio() });
    node.setAttr("studioType", "image");
    node.setAttr("slotIndex", source.slot_index);
    const clampAfterScale = (imageNode) => {
      const minScale = Math.max(
        slotGroup.width() / imageNode.width(),
        slotGroup.height() / imageNode.height(),
      );
      const scale = Math.max(minScale, imageNode.scaleX(), imageNode.scaleY());
      imageNode.scale({ x: scale, y: scale });
      const clamped = imageNode.dragBoundFunc()(imageNode.absolutePosition());
      imageNode.position({
        x: clamped.x - slotGroup.absolutePosition().x,
        y: clamped.y - slotGroup.absolutePosition().y,
      });
      if (imageNode.filters().length > 0) {
        imageNode.clearCache();
        imageNode.cache({ pixelRatio: filterCachePixelRatio() });
      }
      updateAfterTransform(imageNode);
    };
    registerEditable(node, { layer: slotGroup, onTransformEnd: clampAfterScale });
    return true;
  }

  function addTextNode(item, index) {
    const id = `text-layer-${index + 1}`;
    const node = new K.Text({
      x: item.x * displayScale,
      y: item.y * displayScale,
      text: item.content,
      fontFamily: item.font_family,
      fontSize: item.font_size * displayScale,
      fill: item.color,
      rotation: item.rotation,
      draggable: true,
      id,
    });
    node.setAttr("studioType", "text");
    node.setAttr("textIndex", index);
    registerEditable(node);
  }

  async function addStickerNode(item, index) {
    const sticker = getStudioStickerByMarker(item.content);
    if (!sticker) throw new Error("Không tìm thấy mẫu sticker đã lưu.");
    const image = await loadImage(sticker.dataUri);
    const size = item.font_size * displayScale;
    const node = new K.Image({
      x: item.x * displayScale,
      y: item.y * displayScale,
      width: size,
      height: size,
      image,
      rotation: item.rotation,
      draggable: true,
      id: `text-layer-${index + 1}`,
    });
    node.setAttr("studioType", "sticker");
    node.setAttr("textIndex", index);
    node.setAttr("stickerId", sticker.id);
    registerEditable(node);
  }

  function drawBackground() {
    backgroundLayer.destroyChildren();
    const background = parseBackground(currentConfig.background);
    const bgRect = new K.Rect({
      x: 0,
      y: 0,
      width: stage.width(),
      height: stage.height(),
      fill: background.color,
    });
    backgroundLayer.add(bgRect);
    backgroundLayer.batchDraw();
  }

  function drawFrameDecorations() {
    frameLayer.destroyChildren();
    const { frameStyle } = parseBackground(currentConfig.background);
    const inset = Math.max(5, 14 * displayScale);
    const bounds = {
      x: inset,
      y: inset,
      width: stage.width() - inset * 2,
      height: stage.height() - inset * 2,
    };
    const addBorder = (stroke, strokeWidth, padding = 0) => frameLayer.add(new K.Rect({
      x: bounds.x + padding,
      y: bounds.y + padding,
      width: bounds.width - padding * 2,
      height: bounds.height - padding * 2,
      stroke,
      strokeWidth: Math.max(1, strokeWidth * displayScale),
      cornerRadius: 4 * displayScale,
      listening: false,
    }));
    const addStar = (x, y, color, radius = 15) => frameLayer.add(new K.Star({
      x: x * displayScale,
      y: y * displayScale,
      numPoints: 5,
      innerRadius: radius * displayScale * 0.42,
      outerRadius: radius * displayScale,
      fill: color,
      stroke: "#fff",
      strokeWidth: Math.max(1, displayScale),
      listening: false,
    }));
    if (frameStyle === "luxe-christmas") {
      addBorder("#a73545", 13);
      addBorder("#d7aa4a", 3, 10 * displayScale);
      const addPineSprig = (x, y, direction) => {
        const startX = x * displayScale;
        const startY = y * displayScale;
        const endX = (x + direction * 34) * displayScale;
        const endY = (y + 22) * displayScale;
        frameLayer.add(new K.Line({
          points: [startX, startY, endX, endY],
          stroke: "#2f7652",
          strokeWidth: 5 * displayScale,
          lineCap: "round",
          listening: false,
        }));
        for (const step of [0.25, 0.5, 0.75]) {
          const leafX = startX + (endX - startX) * step;
          const leafY = startY + (endY - startY) * step;
          frameLayer.add(new K.Line({
            points: [leafX, leafY, leafX + direction * 11 * displayScale, leafY - 10 * displayScale],
            stroke: "#438c62",
            strokeWidth: 3 * displayScale,
            lineCap: "round",
            listening: false,
          }));
          frameLayer.add(new K.Line({
            points: [leafX, leafY, leafX - direction * 8 * displayScale, leafY + 10 * displayScale],
            stroke: "#438c62",
            strokeWidth: 3 * displayScale,
            lineCap: "round",
            listening: false,
          }));
        }
      };
      for (const [x, y] of [[48, 48], [width - 48, 48], [48, height - 48], [width - 48, height - 48]]) {
        addStar(x, y, "#e7bd59", 16);
        addPineSprig(x, y + 8, x < width / 2 ? 1 : -1);
        frameLayer.add(new K.Circle({
          x: x * displayScale,
          y: (y + 22) * displayScale,
          radius: 5 * displayScale,
          fill: "#3d805c",
          listening: false,
        }));
      }
      for (const x of [width * 0.36, width * 0.64]) {
        frameLayer.add(new K.Circle({
          x: x * displayScale,
          y: 22 * displayScale,
          radius: 8 * displayScale,
          fill: "#d9ad47",
          stroke: "#a73545",
          strokeWidth: 2 * displayScale,
          listening: false,
        }));
      }
    } else if (frameStyle === "midnight-snow") {
      addBorder("#26385f", 15);
      addBorder("#d8e6f4", 2, 12 * displayScale);
      for (const [x, y] of [[52, 52], [width - 52, 52], [52, height - 52], [width - 52, height - 52]]) {
        addStar(x, y, "#f5d477", 17);
      }
      for (const x of [width * 0.32, width * 0.68]) {
        frameLayer.add(new K.Text({
          x: (x - 12) * displayScale,
          y: 12 * displayScale,
          width: 24 * displayScale,
          text: "❄",
          align: "center",
          fontSize: 24 * displayScale,
          fill: "#d7eafa",
          listening: false,
        }));
      }
    } else if (frameStyle === "pastel-y2k") {
      addBorder("#df88aa", 13);
      addBorder("#f6c6d6", 3, 10 * displayScale);
      for (const [x, y] of [[50, 50], [width - 50, 50], [50, height - 50], [width - 50, height - 50]]) {
        frameLayer.add(new K.Text({
          x: (x - 13) * displayScale,
          y: (y - 14) * displayScale,
          width: 26 * displayScale,
          text: "♥",
          align: "center",
          fontSize: 25 * displayScale,
          fill: "#e56d9c",
          listening: false,
        }));
      }
    } else {
      addBorder("#d8c1be", 3);
    }
    frameLayer.batchDraw();
  }

  function drawGuides() {
    guideLayer.destroyChildren();
    for (const zone of currentConfig.locked_zones) {
      guideLayer.add(new K.Rect({
        ...scaledRect(zone.x, zone.y, zone.width, zone.height),
        stroke: "#ffffff99",
        strokeWidth: Math.max(1, displayScale),
        dash: [5 * displayScale, 5 * displayScale],
      }));
    }
    if (currentConfig.qr_zone?.enabled) {
      const zone = currentConfig.qr_zone;
      const rect = scaledRect(zone.x, zone.y, zone.width, zone.height);
      guideLayer.add(new K.Rect({
        ...rect,
        fill: "#fff",
        stroke: "#8C4A60",
        strokeWidth: Math.max(1, 2 * displayScale),
        dash: [5 * displayScale, 4 * displayScale],
        cornerRadius: 4 * displayScale,
      }));
      guideLayer.add(new K.Text({
        ...rect,
        text: "VÙNG QR\nCỐ ĐỊNH",
        align: "center",
        verticalAlign: "middle",
        fontFamily: "Poppins, Arial",
        fontSize: Math.max(8, 11 * displayScale),
        fill: "#8C4A60",
        listening: false,
      }));
    }
    guideLayer.batchDraw();
  }

  function readNodeTransform(node) {
    const slot = node.getAttr("slotIndex");
    const index = currentConfig.image_transforms.findIndex((item) => item.slot_index === slot);
    const previous = currentConfig.image_transforms[index];
    if (index < 0 || !previous) return;
    const slotGroup = node.getParent();
    const crop = node instanceof K.Image && node.crop()
      ? node.crop()
      : previous.crop;
    currentConfig.image_transforms[index] = {
      slot_index: slot,
      x: (slotGroup.x() + node.x()) / displayScale,
      y: (slotGroup.y() + node.y()) / displayScale,
      width: (node.width() * node.scaleX()) / displayScale,
      height: (node.height() * node.scaleY()) / displayScale,
      crop: { x: crop.x, y: crop.y, width: crop.width, height: crop.height },
      rotation: node.rotation(),
      z_index: previous.z_index,
    };
  }

  function getConfig() {
    const nodes = contentLayer.find(".studio-editable");
    nodes.forEach((node, order) => {
      const type = node.getAttr("studioType");
      if (type === "image") readNodeTransform(node);
      if (type === "text" || type === "sticker") {
        const index = node.getAttr("textIndex");
        const item = currentConfig.text_layers[index];
        if (item) {
          item.x = node.x() / displayScale;
          item.y = node.y() / displayScale;
          item.rotation = node.rotation();
          if (type === "text") {
            item.font_size = node.fontSize() / displayScale;
            item.content = node.text();
            item.font_family = node.fontFamily();
            item.color = node.fill();
          } else {
            item.font_size = (node.width() * node.scaleX()) / displayScale;
          }
          item.z_index = order + 1;
        }
      }
    });
    currentConfig.image_transforms.forEach((item) => {
      const node = contentLayer.findOne(`#image-slot-${item.slot_index}`);
      if (node) item.z_index = nodes.indexOf(node) + 1;
    });
    return structuredClone(currentConfig);
  }

  async function render(nextConfig) {
    currentConfig = structuredClone(nextConfig);
    frameStyle = parseBackground(currentConfig.background).frameStyle;
    contentLayer.destroyChildren();
    transformer.nodes([]);
    selectedId = null;
    onSelectionChange(null);
    drawBackground();
    drawFrameDecorations();
    drawGuides();
    const transforms = new Map(currentConfig.image_transforms.map((item) => [item.slot_index, item]));
    const nodes = [
      ...currentConfig.source_images.map((source) => ({
        type: "image",
        zIndex: transforms.get(source.slot_index)?.z_index ?? source.slot_index,
        source,
        transform: transforms.get(source.slot_index),
      })),
      ...currentConfig.text_layers.map((item, index) => ({
        type: getStudioStickerByMarker(item.content) ? "sticker" : "text",
        zIndex: item.z_index,
        item,
        index,
      })),
    ].sort((a, b) => a.zIndex - b.zIndex);
    for (const entry of nodes) {
      if (entry.type === "text") {
        addTextNode(entry.item, entry.index);
        continue;
      }
      if (entry.type === "sticker") {
        await addStickerNode(entry.item, entry.index);
        continue;
      }
      if (!entry.transform) throw new Error(`Thiếu vị trí ảnh số ${entry.source.slot_index}.`);
      if (entry.source.file_id === null) {
        const localSource = localImageSources.get(entry.source.slot_index);
        if (localSource) addImageNode(entry.source, entry.transform, await loadImage(localSource));
        else addImagePlaceholder(entry.source);
      } else {
        await addSourceImage(entry.source, entry.transform);
      }
    }
    stage.off("click tap");
    stage.on("click tap", (event) => {
      if (event.target === stage || event.target.getLayer() === backgroundLayer
        || event.target.getLayer() === frameLayer) choose(null);
    });
    contentLayer.batchDraw();
    return getConfig();
  }

  function select(id) {
    const node = id ? contentLayer.findOne(`#${id}`) : null;
    choose(node || null);
  }

  function setFilter(slotIndex, filter) {
    const source = currentConfig.source_images.find((item) => item.slot_index === slotIndex);
    const node = contentLayer.findOne(`#image-slot-${slotIndex}`);
    if (!source || !node) return false;
    source.filter = filter;
    if (node instanceof K.Image) {
      node.clearCache();
      node.filters(getImageFilter(filter, K));
      if (filter === "Ấm") node.brightness(0.12);
      else node.brightness(0);
      if (filter !== "Gốc") node.cache({ pixelRatio: filterCachePixelRatio() });
      contentLayer.batchDraw();
    }
    emitChange();
    return true;
  }

  function setBackground(color, nextFrameStyle = frameStyle) {
    frameStyle = nextFrameStyle;
    currentConfig.background = { type: "color", value: JSON.stringify({ color, frame_style: frameStyle }) };
    drawBackground();
    drawFrameDecorations();
    const selected = selectedId;
    contentLayer.find(".studio-editable").filter((node) => node.getAttr("studioType") === "image").forEach((node) => {
      if (node instanceof K.Image) {
        node.stroke({
          classic: "#d8c1be",
          "luxe-christmas": "#a73545",
          "midnight-snow": "#26385f",
          "pastel-y2k": "#df88aa",
        }[frameStyle] || "#d8c1be");
      }
    });
    choose(selected ? contentLayer.findOne(`#${selected}`) : null);
    contentLayer.batchDraw();
    emitChange();
  }

  function setFrameStyle(style) {
    const background = parseBackground(currentConfig.background);
    setBackground(background.color, style);
  }

  function addText({ content, zone = "free", fontFamily = "Poppins", fontSize = 34, color = "#8C4A60" }) {
    if (typeof content !== "string" || !content.trim()) return null;
    const maximum = zone === "caption" ? 60 : 300;
    if (Array.from(content).length > maximum) throw new RangeError(`Nội dung ${zone === "caption" ? "chú thích" : "chữ"} tối đa ${maximum} ký tự.`);
    if (!Number.isFinite(fontSize) || fontSize < 12 || fontSize > 120) throw new RangeError("Cỡ chữ phải từ 12 đến 120 px.");
    if (!/^#[0-9a-f]{6}$/i.test(color)) throw new TypeError("Màu chữ không hợp lệ.");
    const item = {
      content,
      zone,
      font_family: fontFamily,
      font_size: Number(fontSize),
      color,
      x: product.width * 0.12,
      y: product.height * (zone === "caption" ? 0.88 : 0.48),
      rotation: 0,
      z_index: currentConfig.text_layers.length + currentConfig.sticker_layers.length + currentConfig.image_transforms.length + 1,
    };
    currentConfig.text_layers.push(item);
    addTextNode(item, currentConfig.text_layers.length - 1);
    select(`text-layer-${currentConfig.text_layers.length}`);
    emitChange();
    return getConfig();
  }

  async function addSticker(name) {
    const sticker = getStudioSticker(name);
    if (!sticker) throw new TypeError("Sticker không hợp lệ.");
    const item = {
      content: sticker.marker,
      zone: "free",
      font_family: "Studio sticker",
      font_size: 82,
      color: sticker.color,
      x: product.width * 0.12,
      y: product.height * 0.48,
      rotation: 0,
      z_index: currentConfig.text_layers.length + currentConfig.image_transforms.length + 1,
    };
    currentConfig.text_layers.push(item);
    const index = currentConfig.text_layers.length - 1;
    await addStickerNode(item, index);
    select(`text-layer-${index + 1}`);
    contentLayer.batchDraw();
    emitChange();
    return getConfig();
  }

  function getSelectedText() {
    const node = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
    if (!node || node.getAttr("studioType") !== "text") return null;
    const item = currentConfig.text_layers[node.getAttr("textIndex")];
    return item ? structuredClone(item) : null;
  }

  function updateSelectedText(changes) {
    const node = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
    if (!node || node.getAttr("studioType") !== "text") return false;
    const item = currentConfig.text_layers[node.getAttr("textIndex")];
    if (!item) return false;
    const next = { ...item, ...changes };
    const maximum = next.zone === "caption" ? 60 : 300;
    if (typeof next.content !== "string" || Array.from(next.content).length > maximum) {
      throw new RangeError(`Nội dung tối đa ${maximum} ký tự.`);
    }
    if (!Number.isFinite(next.font_size) || next.font_size < 12 || next.font_size > 120) {
      throw new RangeError("Cỡ chữ phải từ 12 đến 120 px.");
    }
    if (typeof next.font_family !== "string" || !/^#[0-9a-f]{6}$/i.test(next.color)) {
      throw new TypeError("Phông hoặc màu chữ không hợp lệ.");
    }
    Object.assign(item, next);
    node.text(item.content);
    node.fontFamily(item.font_family);
    node.fontSize(item.font_size * displayScale);
    node.fill(item.color);
    contentLayer.batchDraw();
    transformerLayer.batchDraw();
    emitChange();
    return true;
  }

  function deleteSelected() {
    const node = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
    if (!node) return false;
    const type = node.getAttr("studioType");
    if (type === "image") {
      const slot = node.getAttr("slotIndex");
      localImageSources.delete(slot);
      const source = currentConfig.source_images.find((item) => item.slot_index === slot);
      if (source) { source.file_id = null; source.filter = "Gốc"; }
      const transform = currentConfig.image_transforms.find((item) => item.slot_index === slot);
      node.destroy();
      if (source && transform) addImagePlaceholder(source);
    } else if (type === "text" || type === "sticker") {
      const index = node.getAttr("textIndex");
      currentConfig.text_layers.splice(index, 1);
      node.destroy();
      contentLayer.getChildren((child) => (
        child.getAttr("studioType") === "text" || child.getAttr("studioType") === "sticker"
      )).forEach((child) => {
        if (child.getAttr("textIndex") > index) {
          const nextIndex = child.getAttr("textIndex") - 1;
          child.setAttr("textIndex", nextIndex);
          child.id(`text-layer-${nextIndex + 1}`);
        }
      });
    }
    choose(null);
    emitChange();
    return true;
  }

  function moveSelected(direction) {
    const node = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
    if (!node) return false;
    if (direction === "front" || node.getAttr("studioType") === "image") node.moveToTop();
    else node.moveToBottom();
    contentLayer.batchDraw();
    emitChange();
    return true;
  }

  function setImage(slotIndex, fileId) {
    const source = currentConfig.source_images.find((item) => item.slot_index === slotIndex);
    if (!source) throw new RangeError("Ô ảnh không tồn tại.");
    source.file_id = fileId;
    return render(currentConfig);
  }

  async function setLocalImage(slotIndex, sourceUrl) {
    const source = currentConfig.source_images.find((item) => item.slot_index === slotIndex);
    const transform = currentConfig.image_transforms.find((item) => item.slot_index === slotIndex);
    if (!source || !transform) throw new RangeError("Ô ảnh không tồn tại.");
    if (typeof sourceUrl !== "string" || !/^(?:blob:|data:image\/)/.test(sourceUrl)) {
      throw new TypeError("Đường dẫn ảnh xem trước không hợp lệ.");
    }
    source.file_id = null;
    localImageSources.set(slotIndex, sourceUrl);
    const previous = contentLayer.findOne(`#image-slot-${slotIndex}`);
    if (previous) previous.destroy();
    addImageNode(source, transform, await loadImage(sourceUrl));
    contentLayer.batchDraw();
    choose(contentLayer.findOne(`#image-slot-${slotIndex}`));
    emitChange();
    return getConfig();
  }

  function clearLocalImages() {
    localImageSources.clear();
  }

  function getLocalImage(slotIndex) {
    return localImageSources.get(slotIndex) || null;
  }

  function getUnavailableSourceSlots() {
    return currentConfig.source_images
      .filter((source) => {
        const node = contentLayer.findOne(`#image-slot-${source.slot_index}`);
        return !Number.isSafeInteger(source.file_id)
          || source.file_id < 1
          || !node
          || node.getAttr("studioType") !== "image";
      })
      .map((source) => source.slot_index);
  }

  async function exportDataUrl(pixelRatio = 2) {
    const wasVisible = transformer.visible();
    const guidesWereVisible = guideLayer.visible();
    transformer.hide();
    guideLayer.hide();
    transformer.nodes([]);
    transformerLayer.batchDraw();
    try {
      return stage.toDataURL({ mimeType: "image/png", pixelRatio: Math.max(2, pixelRatio, 1 / displayScale) });
    } finally {
      if (guidesWereVisible) guideLayer.show();
      const selectedNode = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
      transformer.nodes(selectedNode ? [selectedNode] : []);
      if (wasVisible) transformer.show();
      else transformer.hide();
      transformerLayer.batchDraw();
      guideLayer.batchDraw();
    }
  }

  await render(config);
  return {
    getConfig,
    render,
    select,
    setFilter,
    setBackground,
    setFrameStyle,
    addText,
    deleteSelected,
    moveSelected,
    setImage,
    setLocalImage,
    clearLocalImages,
    getLocalImage,
    getUnavailableSourceSlots,
    addSticker,
    getSelectedText,
    updateSelectedText,
    exportDataUrl,
    get selectedId() { return selectedId; },
    get scale() { return displayScale; },
    destroy() {
      destroyed = true;
      stage.destroy();
      host.replaceChildren();
    },
  };
}

export function mountStudioCanvas(context) {
  return mountStudioCanvasInternal(context);
}
