const { AppError } = require("../../utils/app-error");

const MAX_CANVAS_BYTES = 512 * 1024;
const MAX_FILE_ID = 2147483647;

function invalid(message = "Dữ liệu thiết kế không hợp lệ.") {
  return new AppError(400, "INVALID_DESIGN", message);
}

function positiveInt(value, name) {
  if (!/^[1-9]\d*$/.test(String(value ?? ""))) {
    throw invalid(`${name} phải là số nguyên dương.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > MAX_FILE_ID) {
    throw invalid(`${name} vượt phạm vi INT.`);
  }
  return parsed;
}

function optionalFileId(value, name) {
  if (value === undefined || value === null) return null;
  return positiveInt(value, name);
}

function draftFileReferences(body) {
  const previewFileId = optionalFileId(body.preview_file_id, "preview_file_id");
  const printFileId = optionalFileId(body.print_file_id, "print_file_id");
  if (previewFileId !== null || printFileId !== null) {
    throw invalid("File preview và PNG in chỉ được gắn qua API hoàn tất xuất Studio.");
  }
  return { previewFileId: null, printFileId: null };
}

function templateSelector(body) {
  if (body.template_id !== undefined && body.template_code !== undefined) {
    throw invalid("Chỉ cung cấp template_id hoặc template_code, không cung cấp cả hai.");
  }
  if (body.template_id !== undefined) {
    return { templateId: positiveInt(body.template_id, "template_id"), templateCode: null };
  }
  if (typeof body.template_code === "string"
    && body.template_code.length <= 64
    && /^TPL-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(body.template_code)) {
    return { templateId: null, templateCode: body.template_code };
  }
  throw invalid("Cần template_id INT hoặc template_code hợp lệ.");
}

function object(value, name) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw invalid(`${name} phải là object.`);
  }
  return value;
}

function exactKeys(value, keys, name) {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw invalid(`${name} chứa tên trường không hợp lệ.`);
  }
}

function finite(value, name, { min = -Infinity, max = Infinity, inclusiveMin = true } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)
    || (inclusiveMin ? value < min : value <= min) || value > max) {
    throw invalid(`${name} không hợp lệ.`);
  }
}

function integer(value, name, min = 0) {
  if (!Number.isSafeInteger(value) || value < min || value > MAX_FILE_ID) {
    throw invalid(`${name} phải là số nguyên hợp lệ.`);
  }
}

function string(value, name, maxLength) {
  if (typeof value !== "string" || (maxLength !== undefined && Array.from(value).length > maxLength)) {
    throw invalid(`${name} không hợp lệ hoặc vượt giới hạn ký tự.`);
  }
}

// Cạnh ngắn của vùng QR trong template in SP7 hiện hành.
const SP7_MIN_QR_SIDE = 296;

function validateSp7QrZone(zone) {
  const qr = object(zone, "qr_zone");
  exactKeys(qr, ["enabled", "x", "y", "width", "height", "locked"], "qr_zone");
  if (qr.enabled !== true || qr.locked !== true) {
    throw invalid("Vùng QR SP7 phải bật và khóa.");
  }
  for (const key of ["x", "y"]) finite(qr[key], `qr_zone.${key}`);
  for (const key of ["width", "height"]) finite(qr[key], `qr_zone.${key}`, { min: 0, inclusiveMin: false });
  if (qr.x < 0 || qr.y < 0 || qr.width < SP7_MIN_QR_SIDE || qr.height < SP7_MIN_QR_SIDE || qr.x + qr.width > 591 || qr.y + qr.height > 1772) {
    throw invalid("Vùng QR SP7 nằm ngoài khổ in hoặc quá nhỏ.");
  }
}

// Kiểm tra cấu trúc canvas theo sản phẩm và số ô đã lưu. Không để lớp ảnh, chữ hay sticker vượt ngoài schema mà các bộ dựng hiểu được.
function validateCanvasConfig(value, productId, savedSlotCount) {
  let serialized;
  if (typeof value === "string") {
    serialized = value;
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    serialized = JSON.stringify(value);
  } else {
    throw invalid("canvas_config_json phải là cấu hình Studio dạng JSON.");
  }

  if (Buffer.byteLength(serialized, "utf8") > MAX_CANVAS_BYTES) {
    throw invalid("canvas_config_json vượt giới hạn 512 KiB.");
  }

  let config;
  try {
    config = JSON.parse(serialized);
  } catch {
    throw invalid("canvas_config_json không phải JSON hợp lệ.");
  }
  object(config, "canvas_config_json");
  exactKeys(config, [
    "source_images",
    "image_transforms",
    "text_layers",
    "sticker_layers",
    "background",
    "locked_zones",
    "qr_zone",
    ...["frame_id", "frame_style"].filter((key) => Object.hasOwn(config, key)),
  ], "canvas_config_json");
  for (const key of ["frame_id", "frame_style"]) {
    if (Object.hasOwn(config, key)) string(config[key], key, 64);
  }

  for (const key of ["source_images", "image_transforms", "text_layers", "sticker_layers", "locked_zones"]) {
    if (!Array.isArray(config[key])) throw invalid(`${key} phải là mảng.`);
  }

  const sourceSlots = new Set();
  for (const [index, item] of config.source_images.entries()) {
    object(item, `source_images[${index}]`);
    exactKeys(item, ["slot_index", "file_id", "filter"], `source_images[${index}]`);
    integer(item.slot_index, `source_images[${index}].slot_index`, 1);
    if (sourceSlots.has(item.slot_index)) throw invalid("slot_index ảnh nguồn bị trùng.");
    sourceSlots.add(item.slot_index);
    if (item.file_id !== null) positiveInt(item.file_id, `source_images[${index}].file_id`);
    string(item.filter, `source_images[${index}].filter`, 30);
  }

  const imageCounts = {
    1: [3, 3],
    2: [4, 4],
    3: [4, 4],
    4: [1, 1],
    5: [1, 1],
    6: [3, 3],
    7: [3, 3],
    8: [1, 3],
  };
  const [minimumImages, maximumImages] = savedSlotCount > 0
    ? [savedSlotCount, savedSlotCount]
    : imageCounts[productId] || [0, 0];
  if (config.source_images.length < minimumImages || config.source_images.length > maximumImages) {
    throw invalid(`Số ảnh nguồn không hợp lệ cho sản phẩm ${productId}.`);
  }

  const transformSlots = new Set();
  for (const [index, item] of config.image_transforms.entries()) {
    object(item, `image_transforms[${index}]`);
    exactKeys(item, ["slot_index", "x", "y", "width", "height", "crop", "rotation", "z_index"], `image_transforms[${index}]`);
    integer(item.slot_index, `image_transforms[${index}].slot_index`, 1);
    if (transformSlots.has(item.slot_index)) throw invalid("slot_index transform bị trùng.");
    transformSlots.add(item.slot_index);
    for (const key of ["x", "y"]) finite(item[key], `image_transforms[${index}].${key}`);
    for (const key of ["width", "height"]) finite(item[key], `image_transforms[${index}].${key}`, { min: 0, inclusiveMin: false });
    const crop = object(item.crop, `image_transforms[${index}].crop`);
    exactKeys(crop, ["x", "y", "width", "height"], `image_transforms[${index}].crop`);
    for (const key of ["x", "y"]) finite(crop[key], `image_transforms[${index}].crop.${key}`);
    for (const key of ["width", "height"]) finite(crop[key], `image_transforms[${index}].crop.${key}`, { min: 0, inclusiveMin: false });
    finite(item.rotation, `image_transforms[${index}].rotation`, { min: -360, max: 360 });
    integer(item.z_index, `image_transforms[${index}].z_index`);
  }
  if (sourceSlots.size !== transformSlots.size
    || [...sourceSlots].some((slot) => !transformSlots.has(slot))) {
    throw invalid("source_images và image_transforms phải khớp slot_index.");
  }

  for (const [index, item] of config.text_layers.entries()) {
    object(item, `text_layers[${index}]`);
    exactKeys(item, ["content", "zone", "font_family", "font_size", "color", "x", "y", "rotation", "z_index"], `text_layers[${index}]`);
    const limit = item.zone === "caption" ? 60 : 300;
    string(item.content, `text_layers[${index}].content`, limit);
    string(item.zone, `text_layers[${index}].zone`, 30);
    string(item.font_family, `text_layers[${index}].font_family`, 100);
    finite(item.font_size, `text_layers[${index}].font_size`, { min: 0, inclusiveMin: false });
    string(item.color, `text_layers[${index}].color`, 32);
    for (const key of ["x", "y", "rotation"]) finite(item[key], `text_layers[${index}].${key}`);
    integer(item.z_index, `text_layers[${index}].z_index`);
  }

  for (const [index, item] of config.sticker_layers.entries()) {
    object(item, `sticker_layers[${index}]`);
    exactKeys(item, ["asset_id", "x", "y", "width", "height", "rotation", "z_index"], `sticker_layers[${index}]`);
    positiveInt(item.asset_id, `sticker_layers[${index}].asset_id`);
    for (const key of ["x", "y", "rotation"]) finite(item[key], `sticker_layers[${index}].${key}`);
    for (const key of ["width", "height"]) finite(item[key], `sticker_layers[${index}].${key}`, { min: 0, inclusiveMin: false });
    integer(item.z_index, `sticker_layers[${index}].z_index`);
  }

  const background = object(config.background, "background");
  exactKeys(background, ["type", "value"], "background");
  if (!["color", "image"].includes(background.type)) throw invalid("background.type không hợp lệ.");
  string(background.value, "background.value", 512);
  if (background.type === 'color' && !/^#[0-9a-f]{6}$/i.test(background.value)) throw invalid('Nền màu phải dùng mã HEX sáu ký tự.');

  for (const [index, item] of config.locked_zones.entries()) {
    object(item, `locked_zones[${index}]`);
    exactKeys(item, ["id", "x", "y", "width", "height", "locked"], `locked_zones[${index}]`);
    string(item.id, `locked_zones[${index}].id`, 64);
    for (const key of ["x", "y"]) finite(item[key], `locked_zones[${index}].${key}`);
    for (const key of ["width", "height"]) finite(item[key], `locked_zones[${index}].${key}`, { min: 0, inclusiveMin: false });
    if (typeof item.locked !== "boolean") throw invalid(`locked_zones[${index}].locked phải là boolean.`);
  }

  if (productId === 7) {
    validateSp7QrZone(config.qr_zone);
  } else if (productId !== undefined && config.qr_zone !== null) {
    throw invalid("qr_zone chỉ được dùng cho sản phẩm 7.");
  } else if (productId === undefined && config.qr_zone !== null) {
    const qr = object(config.qr_zone, "qr_zone");
    exactKeys(qr, ["enabled", "x", "y", "width", "height", "locked"], "qr_zone");
    if (qr.enabled !== true || qr.locked !== true) throw invalid("qr_zone phải enabled và locked.");
    for (const key of ["x", "y"]) finite(qr[key], `qr_zone.${key}`);
    for (const key of ["width", "height"]) finite(qr[key], `qr_zone.${key}`, { min: 0, inclusiveMin: false });
  }

  return serialized;
}

// Tạo mới phải có định danh mẫu và cấu hình hợp lệ. Khi sửa, giữ liên hệ với thiết kế và phiên bản gốc để kiểm tra đúng dữ liệu.
function createDesign(input = {}) {
  const body = input.body || {};
  const productId = positiveInt(body.product_id, "product_id");
  if (productId > 8) throw invalid("product_id không tồn tại trong danh mục hiện tại.");
  const comboGroupId = body.combo_group_id === undefined || body.combo_group_id === null
    ? null
    : positiveInt(body.combo_group_id, "combo_group_id");
  if (productId !== 8 && comboGroupId !== null) {
    throw invalid("combo_group_id chỉ dùng cho sản phẩm 8.");
  }
  const template = templateSelector(body);
  const fileReferences = draftFileReferences(body);
  return {
    productId,
    comboGroupId,
    ...template,
    canvasConfigJson: validateCanvasConfig(body.canvas_config_json, productId),
    ...fileReferences,
  };
}

function updateDesign(input = {}) {
  const body = input.body || {};
  for (const immutable of ["user_id", "product_id", "combo_group_id"]) {
    if (Object.hasOwn(body, immutable)) {
      throw invalid(`${immutable} không thể thay đổi khi cập nhật phiên bản.`);
    }
  }
  const template = templateSelector(body);
  const fileReferences = draftFileReferences(body);
  return {
    designId: positiveInt(input.params?.designId, "design_id"),
    versionId: positiveInt(body.version_id, "version_id"),
    ...template,
    canvasConfigJson: body.canvas_config_json,
    ...fileReferences,
  };
}

function getDesign(input = {}) {
  return {
    designId: positiveInt(input.params?.designId, "design_id"),
    versionId: input.query?.version_id === undefined
      ? null
      : positiveInt(input.query.version_id, "version_id"),
  };
}

function getDesignAsset(input = {}) {
  const kind = input.params?.kind;
  if (kind !== "preview" && kind !== "print") throw invalid("Loại file thiết kế không hợp lệ.");
  return {
    designId: positiveInt(input.params?.designId, "design_id"),
    versionId: positiveInt(input.params?.versionId, "version_id"),
    kind,
  };
}

module.exports = {
  createDesign,
  updateDesign,
  getDesign,
  getDesignAsset,
  validateCanvasConfig,
  validateSp7QrZone,
  SP7_MIN_QR_SIDE,
};
