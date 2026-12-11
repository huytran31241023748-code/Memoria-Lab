import { getStudioSticker, getStudioStickerByMarker } from "./sticker-catalog.js";

function konva() {
  if (!globalThis.Konva) throw new Error("Không tải được thư viện Konva. Vui lòng tải lại trang.");
  return globalThis.Konva;
}

const FRAME_STYLE_ALIASES = Object.freeze({
  "classic-cream": "classic",
  "christmas-red": "luxe-christmas",
  "pine-snow": "midnight-snow",
  "y2k-korea": "pastel-y2k",
  "pastel-floral": "pastel-flower",
});

function normalizeFrameStyle(style) {
  return FRAME_STYLE_ALIASES[style] || style || null;
}

function parseBackground(background) {
  try {
    const value = JSON.parse(background?.value);
    if (value && (typeof value.color === "string" || value.color === null)) return {
      color: value.color,
      backgroundColor: value.background_color ?? (value.frame_id ? null : value.color),
      frameId: value.frame_id ?? value.frame_style ?? null,
      frameStyle: normalizeFrameStyle(value.frame_id ?? value.frame_style),
    };
  } catch {}
  return { color: background?.value || "#F7EEE8", backgroundColor: background?.value || "#F7EEE8", frameId: null, frameStyle: null };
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

// Shared by fixed layouts (SP4/SP6 and the later SP7/SP8 layouts) so every
// editor uses the same slot bounds when fitting, cropping and exporting.
export function getFixedLayoutSlotBounds(config) {
  return new Map((config?.image_transforms || []).map((item) => [item.slot_index, {
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
  }]));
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
  allowFreeImageTransform = false,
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
  const availableHeight = (globalThis.window?.innerWidth || 1024) <= 600 ? 520 : 420;
  const displayScale = getStudioDisplayScale(width, height, availableWidth, availableHeight);
  const baseSlotBounds = getFixedLayoutSlotBounds(config);
  const initialSlotBounds = new Map(baseSlotBounds);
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
        if (!allowFreeImageTransform && (newBox.width < slot.width() || newBox.height < slot.height())) return oldBox;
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
  if (allowFreeImageTransform) transformer.hide();
  let currentConfig = structuredClone(config);
  let selectedId = null;
  let frameStyle = parseBackground(currentConfig.background).frameStyle;
  let destroyed = false;
  const localImageSources = new Map();
  let fixedLayoutBackgroundImage = null;

  function updateSlotBoundsForFrame(style) {
    for (const [slot, bounds] of baseSlotBounds) {
      if (style === "classic" || style === "classic-cream") {
        initialSlotBounds.set(slot, { ...bounds });
        continue;
      }
      const horizontalInset = Math.min(28, bounds.width * 0.045);
      const verticalInset = Math.min(18, bounds.height * 0.035);
      const bottomInset = Math.min(72, bounds.height * 0.12);
      initialSlotBounds.set(slot, {
        x: bounds.x + horizontalInset,
        y: bounds.y + verticalInset,
        width: bounds.width - horizontalInset * 2,
        height: bounds.height - verticalInset - bottomInset,
      });
    }
  }
  updateSlotBoundsForFrame(frameStyle);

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
    if (allowFreeImageTransform && node.getAttr("studioType") === "image") {
      transformer.nodes([]);
      transformer.hide();
    } else {
      transformer.nodes([node]);
      transformer.rotateEnabled(node.getAttr("studioType") !== "image");
      transformer.show();
    }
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

  function createSlotGroup(source, transform = null) {
    const bounds = initialSlotBounds.get(source.slot_index);
    if (!bounds) throw new Error(`Thiếu khung cắt cho ô ảnh ${source.slot_index}.`);
    const id = `image-slot-group-${source.slot_index}`;
    const existing = contentLayer.findOne(`#${id}`);
    const slotRotation = allowFreeImageTransform && product.width === 1748 && product.height === 2480
      ? Number(transform?.rotation || 0) : 0;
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
      existing.rotation(slotRotation);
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
      rotation: slotRotation,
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
    const transform = currentConfig.image_transforms.find((item) => item.slot_index === source.slot_index);
    const slotGroup = createSlotGroup(source, transform);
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
    const slotGroup = createSlotGroup(source, transform);
    addSlotBacking(slotGroup, source.slot_index);
    const isInitialCover = transform.crop.width <= 1;
    const cover = isInitialCover
      ? getCoverGeometry(image, slotGroup.width(), slotGroup.height())
      : {
        width: transform.width * displayScale,
        height: transform.height * displayScale,
        crop: transform.crop,
      };
    const coverScale = Math.max(
      slotGroup.width() / cover.width,
      slotGroup.height() / cover.height,
    );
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
      rotation: allowFreeImageTransform && product.width === 1748 && product.height === 2480 ? 0 : (transform.rotation || 0),
      id: `image-slot-${source.slot_index}`,
      stroke: frame,
      strokeWidth: 1,
      filters: getImageFilter(source.filter, K),
      dragBoundFunc(position) {
        const imageWidth = node.width() * node.scaleX();
        const imageHeight = node.height() * node.scaleY();
        const parentPosition = slotGroup.absolutePosition();
        if (!slotGroup.rotation()) return clampCoverPosition(position, parentPosition, slotGroup.width(), slotGroup.height(), imageWidth, imageHeight);
        const parentTransform = slotGroup.getAbsoluteTransform().copy();
        const localPosition = parentTransform.invert().point(position);
        const localClamped = clampCoverPosition(
          localPosition,
          { x: 0, y: 0 },
          slotGroup.width(),
          slotGroup.height(),
          imageWidth,
          imageHeight,
        );
        return parentTransform.point(localClamped);
      },
    });
    if (source.filter === "Ấm") node.brightness(0.12);
    if (source.filter !== "Gốc") node.cache({ pixelRatio: filterCachePixelRatio() });
    node.setAttr("studioType", "image");
    node.setAttr("slotIndex", source.slot_index);
    node.setAttr("coverScale", coverScale);
    node.setAttr("baseWidth", node.width());
    node.setAttr("baseHeight", node.height());
    const clampAfterScale = (imageNode) => {
      const minScale = allowFreeImageTransform ? imageNode.getAttr("coverScale") : Math.max(
        slotGroup.width() / imageNode.width(),
        slotGroup.height() / imageNode.height(),
      );
      const scale = allowFreeImageTransform
        ? Math.min(4, Math.max(minScale, imageNode.scaleX(), imageNode.scaleY()))
        : Math.max(minScale, imageNode.scaleX(), imageNode.scaleY());
      imageNode.scale({ x: scale, y: scale });
      const clamped = imageNode.dragBoundFunc()(imageNode.absolutePosition());
      const localClamped = slotGroup.getAbsoluteTransform().copy().invert().point(clamped);
      imageNode.position({
        x: localClamped.x,
        y: localClamped.y,
      });
      if (imageNode.filters().length > 0) {
        imageNode.clearCache();
        imageNode.cache({ pixelRatio: filterCachePixelRatio() });
      }
      updateAfterTransform(imageNode);
    };
    registerEditable(node, { layer: slotGroup, onTransformEnd: clampAfterScale });
    node.setAttr("clampAfterScale", clampAfterScale);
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
      fill: background.color || "#F7EEE8",
    });
    backgroundLayer.add(bgRect);
    backgroundLayer.batchDraw();
  }

  function drawFrameDecorations() {
    frameLayer.destroyChildren();
    if (product.fixedLayout) {
      const drawWoodFrame = ({ x = 0, y = 0, frameWidth = width, frameHeight = height }) => {
        const wood = ["#b97845", "#d29a61", "#9b5d37", "#e2b57c"];
        const outer = scaledRect(x, y, frameWidth, frameHeight);
        frameLayer.add(new K.Rect({ ...outer, fill: wood[1], listening: false }));
        frameLayer.add(new K.Rect({
          x: (x + 12) * displayScale,
          y: (y + 12) * displayScale,
          width: (frameWidth - 24) * displayScale,
          height: (frameHeight - 24) * displayScale,
          fill: "#f7f3ef",
          stroke: wood[0],
          strokeWidth: 8 * displayScale,
          listening: false,
        }));
        for (let index = 0; index < 7; index += 1) {
          const lineY = (y + 28 + index * 18) * displayScale;
          frameLayer.add(new K.Line({
            points: [(x + 18) * displayScale, lineY, (x + frameWidth - 18) * displayScale, lineY + (index % 2 ? 2 : -2) * displayScale],
            stroke: wood[index % wood.length],
            opacity: .35,
            strokeWidth: Math.max(1, displayScale),
            listening: false,
          }));
        }
        frameLayer.add(new K.Rect({
          x: (x + 27) * displayScale,
          y: (y + 27) * displayScale,
          width: (frameWidth - 54) * displayScale,
          height: (frameHeight - 54) * displayScale,
          stroke: "#8f5735",
          strokeWidth: 2 * displayScale,
          listening: false,
        }));
      };
      const scrapbook = product.layout === "fixed" && product.width === 1748 && product.height === 2480;
      if (product.layout === "qr-strip") {
        frameLayer.add(new K.Rect({ x: 0, y: 0, width: stage.width(), height: stage.height(), fill: "#f7f3ef", listening: false }));
        frameLayer.add(new K.Rect({ x: 18 * displayScale, y: 18 * displayScale, width: stage.width() - 36 * displayScale, height: stage.height() - 36 * displayScale, stroke: "#d29a61", strokeWidth: 8 * displayScale, listening: false }));
      } else if (product.layout === "combo") {
        frameLayer.add(new K.Rect({ x: 0, y: 0, width: stage.width(), height: stage.height(), fill: "#fbf8f3", listening: false }));
        frameLayer.add(new K.Rect({ x: 18 * displayScale, y: 18 * displayScale, width: 555 * displayScale, height: stage.height() - 36 * displayScale, fill: "#f7eee8", stroke: "#d8c1be", strokeWidth: 5 * displayScale, listening: false }));
        drawWoodFrame({ x: 675, frameWidth: 1159, frameHeight: height });
      } else if (!scrapbook) {
        drawWoodFrame({});
      } else {
        if (fixedLayoutBackgroundImage) {
          frameLayer.add(new K.Image({
            x: 0,
            y: 0,
            width: stage.width(),
            height: stage.height(),
            image: fixedLayoutBackgroundImage,
            listening: false,
          }));
        }
      }
      if (product.layout === "qr-strip" || product.layout === "combo") {
        for (const bounds of initialSlotBounds.values()) {
          const rect = scaledRect(bounds.x, bounds.y, bounds.width, bounds.height);
          frameLayer.add(new K.Rect({ ...rect, stroke: "#d8c1be", strokeWidth: 8 * displayScale, cornerRadius: 4 * displayScale, listening: false }));
        }
      }
      if (product.layout === "qr-strip" && currentConfig.qr_zone?.enabled) {
        const zone = currentConfig.qr_zone;
        const rect = scaledRect(zone.x, zone.y, zone.width, zone.height);
        frameLayer.add(new K.Rect({
          ...rect,
          fill: "#fff",
          stroke: "#8C4A60",
          strokeWidth: Math.max(1, 2 * displayScale),
          dash: [5 * displayScale, 4 * displayScale],
          cornerRadius: 4 * displayScale,
          listening: false,
        }));
        frameLayer.add(new K.Text({
          ...rect,
          text: "Vị trí mã QR\n(cấp sau khi đặt hàng)",
          align: "center",
          verticalAlign: "middle",
          fontFamily: "Poppins, Arial",
          fontSize: Math.max(8, 11 * displayScale),
          fill: "#8C4A60",
          listening: false,
        }));
      }
      frameLayer.batchDraw();
      return;
    }
    const { frameStyle } = parseBackground(currentConfig.background);
    const theme = {
      classic: { fill: null, border: "#d8c1be", accent: "#8a4c61", label: "" },
      "luxe-christmas": { fill: "#a8282b", border: "#f4d27d", accent: "#fff6df", label: "Merry & Bright · Memoria Lab" },
      "midnight-snow": { fill: "#243552", border: "#dceafa", accent: "#f5d477", label: "Winter story · Memoria Lab" },
      "pastel-y2k": { fill: "#edd4e3", border: "#df88aa", accent: "#8a4c61", label: "My Story · Memoria Lab" },
    }[frameStyle] || { fill: null, border: "#d8c1be", accent: "#8a4c61", label: "" };
    const extraThemes = {
      "retro-film": { fill: "#24242a", border: "#f3eee5", accent: "#f3eee5", label: "Frame 01 - Memoria Lab" },
      gingerbread: { fill: "#b96545", border: "#fff0cf", accent: "#fff0cf", label: "Sweet memories - Memoria Lab" },
      "pastel-flower": { fill: "#f5e5ef", border: "#b7749d", accent: "#7d5275", label: "Little bloom - Memoria Lab" },
      "gold-party": { fill: "#574052", border: "#e5bd59", accent: "#fff1b8", label: "Celebrate - Memoria Lab" },
    };
    const selectedTheme = extraThemes[frameStyle];
    if (selectedTheme) Object.assign(theme, selectedTheme);
    if (theme.fill) {
      frameLayer.add(new K.Rect({
        x: 0,
        y: 0,
        width: stage.width(),
        height: stage.height(),
        fill: theme.fill,
        listening: false,
      }));
      const footerHeight = Math.min(stage.height() * 0.12, 112 * displayScale);
      frameLayer.add(new K.Rect({
        x: 0,
        y: stage.height() - footerHeight,
        width: stage.width(),
        height: footerHeight,
        fill: frameStyle === "pastel-y2k" ? "#f9eef5" : theme.border,
        opacity: .96,
        listening: false,
      }));
    }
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
    const addText = (text, x, y, width, fontSize, fill, align = "center") => frameLayer.add(new K.Text({
      x: x * displayScale,
      y: y * displayScale,
      width: width * displayScale,
      text,
      align,
      fontFamily: "Playfair Display, Georgia",
      fontSize: fontSize * displayScale,
      fill,
      listening: false,
    }));
    const drawSparkles = (points, color) => points.forEach(([x, y, radius = 10]) => addStar(x, y, color, radius));
    const drawSnowflakes = (color, count = 28) => {
      for (let index = 0; index < count; index += 1) {
        const x = 34 + ((index * 83) % Math.max(40, width - 68));
        const y = 26 + ((index * 137) % Math.max(40, height - 150));
        frameLayer.add(new K.Text({ x: (x - 10) * displayScale, y: (y - 10) * displayScale, width: 20 * displayScale, text: "✦", align: "center", fontSize: (8 + (index % 3) * 3) * displayScale, fill: color, listening: false }));
      }
    };
    const drawFairyLights = (color, count = 12) => {
      const points = Array.from({ length: count }, (_, index) => [24 + (index * (width - 48)) / (count - 1), 22]);
      frameLayer.add(new K.Line({ points: points.flatMap(([x, y]) => [x * displayScale, (y + Math.sin(x) * 3) * displayScale]), stroke: color, strokeWidth: 2 * displayScale, listening: false }));
      points.forEach(([x, y], index) => frameLayer.add(new K.Circle({ x: x * displayScale, y: (y + 5) * displayScale, radius: (index % 2 ? 5 : 4) * displayScale, fill: index % 3 ? "#f4d27d" : "#fff6df", shadowColor: color, shadowBlur: 10 * displayScale, listening: false })));
    };
    const drawPineGarland = (y, color = "#2f7652") => {
      frameLayer.add(new K.Line({ points: [20 * displayScale, y * displayScale, (width / 2) * displayScale, (y + 12) * displayScale, (width - 20) * displayScale, y * displayScale], stroke: color, strokeWidth: 8 * displayScale, lineCap: "round", listening: false }));
      for (let x = 38; x < width - 24; x += 52) {
        frameLayer.add(new K.Circle({ x: x * displayScale, y: (y + 9) * displayScale, radius: 6 * displayScale, fill: "#a8282b", listening: false }));
        addStar(x + 12, y + 3, "#f4d27d", 5);
      }
    };
    const drawRibbonBow = (x, y, color = "#a8282b") => {
      frameLayer.add(new K.Ellipse({ x: (x - 12) * displayScale, y: y * displayScale, radiusX: 18 * displayScale, radiusY: 10 * displayScale, fill: color, rotation: -22, listening: false }));
      frameLayer.add(new K.Ellipse({ x: (x + 12) * displayScale, y: y * displayScale, radiusX: 18 * displayScale, radiusY: 10 * displayScale, fill: color, rotation: 22, listening: false }));
      frameLayer.add(new K.Circle({ x: x * displayScale, y: y * displayScale, radius: 7 * displayScale, fill: "#f4d27d", listening: false }));
    };
    const drawFloralVine = (color = "#d77f9d") => {
      for (let x = 32; x < width - 20; x += 54) {
        frameLayer.add(new K.Line({ points: [x * displayScale, (height - 106) * displayScale, (x + 18) * displayScale, (height - 92) * displayScale], stroke: "#6c9b74", strokeWidth: 3 * displayScale, listening: false }));
        addStar(x, height - 106, color, 7);
      }
    };
    const drawFilmSprockets = () => {
      for (const x of [18, width - 18]) for (let y = 70; y < height - 80; y += 70) frameLayer.add(new K.Rect({ x: (x - 7) * displayScale, y: y * displayScale, width: 14 * displayScale, height: 28 * displayScale, cornerRadius: 3 * displayScale, fill: "#f3eee5", listening: false }));
    };
    const drawConfetti = (color = "#e5bd59", count = 34) => {
      for (let index = 0; index < count; index += 1) {
        const x = 28 + ((index * 97) % Math.max(40, width - 56));
        const y = 28 + ((index * 151) % Math.max(40, height - 130));
        frameLayer.add(new K.Line({ points: [x * displayScale, y * displayScale, (x + 8) * displayScale, (y + 4) * displayScale], stroke: color, strokeWidth: 3 * displayScale, lineCap: "round", rotation: index % 2 ? 10 : -10, listening: false }));
      }
    };
    const drawSlotFrames = (outer, inner) => {
      for (const bounds of initialSlotBounds.values()) {
        const rect = scaledRect(bounds.x, bounds.y, bounds.width, bounds.height);
        frameLayer.add(new K.Rect({ ...rect, stroke: outer, strokeWidth: 10 * displayScale, cornerRadius: 6 * displayScale, listening: false }));
        frameLayer.add(new K.Rect({ x: rect.x + 8 * displayScale, y: rect.y + 8 * displayScale, width: rect.width - 16 * displayScale, height: rect.height - 16 * displayScale, stroke: inner, strokeWidth: 3 * displayScale, cornerRadius: 4 * displayScale, listening: false }));
        for (const [x, y] of [[bounds.x + 14, bounds.y + 14], [bounds.x + bounds.width - 14, bounds.y + 14], [bounds.x + 14, bounds.y + bounds.height - 14], [bounds.x + bounds.width - 14, bounds.y + bounds.height - 14]]) addStar(x, y, inner, 6);
      }
    };
    if (frameStyle === "luxe-christmas") {
      addBorder("#a8282b", 26);
      addBorder("#f4d27d", 5, 13 * displayScale);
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
      for (const x of [width * .2, width * .5, width * .8]) addStar(x, 30, "#fff6df", 10);
      for (const x of [width * .15, width * .85]) addText("❄", x - 18, 76, 36, 22, "#fff6df");
      addText(theme.label, 22, height - 82, width - 44, 22, "#8f313b");
    } else if (frameStyle === "midnight-snow") {
      addBorder("#243552", 28);
      addBorder("#dceafa", 5, 13 * displayScale);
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
      for (const x of [width * .18, width * .5, width * .82]) addText("✦", x - 18, 68, 36, 22, "#f5d477");
      for (const x of [width * .28, width * .72]) {
        frameLayer.add(new K.RegularPolygon({
          x: x * displayScale,
          y: (height - 56) * displayScale,
          sides: 3,
          radius: 28 * displayScale,
          fill: "#3f6a5a",
          stroke: "#dceafa",
          strokeWidth: 2 * displayScale,
          rotation: 180,
          listening: false,
        }));
      }
      addText(theme.label, 22, height - 82, width - 44, 22, "#243552");
    } else if (frameStyle === "pastel-y2k") {
      addBorder("#df88aa", 25);
      addBorder("#f6c6d6", 5, 13 * displayScale);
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
      for (const x of [width * .2, width * .5, width * .8]) addText("✦", x - 16, 28, 32, 20, "#df88aa");
      addText(theme.label, 22, height - 82, width - 44, 22, "#8a4c61");
    } else if (selectedTheme) {
      addBorder(theme.border, 28);
      addBorder(theme.accent, 5, 13 * displayScale);
      addText(theme.label, 22, height - 82, width - 44, 22, theme.accent);
      const edgeXs = [width * .18, width * .38, width * .62, width * .82];
      if (frameStyle === "retro-film") {
        for (const x of [18, width - 18]) for (const y of [90, 190, 290, 390, 490, 590, 690, 790, 890, 990, 1090, 1190, 1290, 1390, 1490, 1590]) frameLayer.add(new K.Circle({ x: x * displayScale, y: y * displayScale, radius: 7 * displayScale, fill: theme.accent, listening: false }));
      } else if (frameStyle === "gingerbread") {
        for (const x of edgeXs) addText("•", x - 10, 28, 20, 26, theme.accent);
      } else if (frameStyle === "pastel-flower") {
        for (const [x, y] of [[48, 48], [width - 48, 48], [48, height - 48], [width - 48, height - 48]]) addText("✿", x - 18, y - 17, 36, 28, theme.border);
      } else {
        for (const [x, y] of [[48, 48], [width - 48, 48], [48, height - 48], [width - 48, height - 48]]) addStar(x, y, theme.border, 17);
        for (const x of edgeXs) addStar(x, 30, theme.accent, 9);
      }
    } else if (!frameStyle) {
      addBorder("#d8c1be", 20);
      frameLayer.add(new K.Rect({
        x: 20 * displayScale,
        y: (height - 118) * displayScale,
        width: (width - 40) * displayScale,
        height: 76 * displayScale,
        fill: "#ffffff55",
        listening: false,
      }));
      addText("MEMORIA LAB", 22, height - 86, width - 44, 22, "#5f414a");
    } else {
      addBorder("#d8c1be", 5);
    }
    if (frameStyle) {
      drawSlotFrames(theme.border, theme.accent);
    } else {
      for (const bounds of initialSlotBounds.values()) {
        const rect = scaledRect(bounds.x, bounds.y, bounds.width, bounds.height);
        frameLayer.add(new K.Rect({ ...rect, stroke: "#d8c1be", strokeWidth: 10 * displayScale, listening: false }));
        frameLayer.add(new K.Rect({ x: rect.x + 8 * displayScale, y: rect.y + 8 * displayScale, width: rect.width - 16 * displayScale, height: rect.height - 16 * displayScale, stroke: "#ffffff", strokeWidth: 3 * displayScale, listening: false }));
      }
    }
    if (frameStyle === "luxe-christmas") {
      drawPineGarland(34);
      drawFairyLights("#f4d27d");
      drawRibbonBow(width / 2, height - 44);
      drawSnowflakes("#fff6df", 30);
    } else if (frameStyle === "midnight-snow") {
      drawSnowflakes("#dceafa", 42);
      drawSparkles([[42, 42, 12], [width - 42, 42, 12], [42, height - 54, 12], [width - 42, height - 54, 12]], "#f5d477");
      for (const x of [46, width - 46]) frameLayer.add(new K.RegularPolygon({ x: x * displayScale, y: (height - 50) * displayScale, sides: 3, radius: 24 * displayScale, fill: "#3f6a5a", stroke: "#dceafa", strokeWidth: 2 * displayScale, rotation: 180, listening: false }));
    } else if (frameStyle === "pastel-y2k") {
      drawFloralVine("#df88aa");
      drawSparkles([[42, 42, 12], [width - 42, 42, 12], [42, height - 52, 12], [width - 42, height - 52, 12]], "#e56d9c");
      drawConfetti("#b18bd1", 24);
    } else if (frameStyle === "pastel-flower") {
      drawFloralVine("#d77f9d");
      drawRibbonBow(width / 2, 30, "#d77f9d");
      drawSparkles([[42, 42, 8], [width - 42, 42, 8], [42, height - 54, 8], [width - 42, height - 54, 8]], "#b7749d");
    } else if (frameStyle === "retro-film") {
      drawFilmSprockets();
      drawConfetti("#d58b42", 18);
    } else if (frameStyle === "gingerbread") {
      drawConfetti("#fff0cf", 32);
      drawRibbonBow(width / 2, 30, "#a8282b");
      drawSparkles([[42, 42, 9], [width - 42, 42, 9], [42, height - 54, 9], [width - 42, height - 54, 9]], "#fff0cf");
    } else if (frameStyle === "gold-party") {
      drawConfetti("#e5bd59", 46);
      drawSparkles([[42, 42, 14], [width - 42, 42, 14], [42, height - 54, 14], [width - 42, height - 54, 14]], "#fff1b8");
      drawFairyLights("#e5bd59", 16);
    } else if (frameStyle === "classic") {
      drawSparkles([[44, 44, 8], [width - 44, 44, 8], [44, height - 52, 8], [width - 44, height - 52, 8]], "#a97862");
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
    if (currentConfig.qr_zone?.enabled && !product.fixedLayout) {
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
        text: "Vị trí mã QR\n(cấp sau khi đặt hàng)",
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
      rotation: allowFreeImageTransform && product.width === 1748 && product.height === 2480
        ? slotGroup.rotation() + node.rotation()
        : node.rotation(),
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

  function setBackground(color, nextFrameStyle = null, nextFrameId = nextFrameStyle) {
    frameStyle = normalizeFrameStyle(nextFrameStyle);
    currentConfig.background = {
      type: "color",
      value: JSON.stringify({
        color: color || "#F7EEE8",
        background_color: color || null,
        frame_id: nextFrameId || null,
        frame_style: frameStyle,
      }),
    };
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

  async function setFrameStyle(style) {
    updateSlotBoundsForFrame(style);
    setBackground(null, style, style);
    await render(currentConfig);
    return getConfig();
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

  async function swapSlots(firstSlot, secondSlot) {
    if (firstSlot === secondSlot) return getConfig();
    const first = currentConfig.source_images.find((item) => item.slot_index === firstSlot);
    const second = currentConfig.source_images.find((item) => item.slot_index === secondSlot);
    const firstTransform = currentConfig.image_transforms.find((item) => item.slot_index === firstSlot);
    const secondTransform = currentConfig.image_transforms.find((item) => item.slot_index === secondSlot);
    if (!first || !second || !firstTransform || !secondTransform) throw new RangeError("Ô ảnh không tồn tại.");
    [first.file_id, second.file_id] = [second.file_id, first.file_id];
    [first.filter, second.filter] = [second.filter, first.filter];
    const transformKeys = ["crop", "width", "height", "x", "y", "rotation"];
    for (const key of transformKeys) [firstTransform[key], secondTransform[key]] = [secondTransform[key], firstTransform[key]];
    const firstLocal = localImageSources.get(firstSlot);
    const secondLocal = localImageSources.get(secondSlot);
    if (secondLocal) localImageSources.set(firstSlot, secondLocal); else localImageSources.delete(firstSlot);
    if (firstLocal) localImageSources.set(secondSlot, firstLocal); else localImageSources.delete(secondSlot);
    await render(currentConfig);
    emitChange();
    return getConfig();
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

  function getSelectedImageScale() {
    const node = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
    return node?.getAttr("studioType") === "image" ? node.scaleX() : null;
  }

  function setSelectedImageScale(value) {
    const node = selectedId ? contentLayer.findOne(`#${selectedId}`) : null;
    if (!node || node.getAttr("studioType") !== "image") return null;
    const minScale = Number(node.getAttr("coverScale")) || 1;
    const scale = Math.min(4, Math.max(minScale, Number(value) || minScale));
    node.scale({ x: scale, y: scale });
    node.getAttr("clampAfterScale")?.(node);
    contentLayer.batchDraw();
    transformerLayer.batchDraw();
    return scale;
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

  if (product.layout === "fixed" && product.width === 1748 && product.height === 2480) {
    try { fixedLayoutBackgroundImage = await loadImage("images/sp6-scrapbook-bg.png"); }
    catch (error) { onImageLoadError(error); }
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
    swapSlots,
    setLocalImage,
    clearLocalImages,
    getLocalImage,
    getSelectedImageScale,
    setSelectedImageScale,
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
