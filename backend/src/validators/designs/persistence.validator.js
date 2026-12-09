const { AppError } = require("../../utils/app-error");

const MAX_CANVAS_BYTES = 512 * 1024;
const MAX_IMAGE_BYTES = 1.2 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function invalid(message = "Dữ liệu thiết kế không hợp lệ.") {
  return new AppError(400, "INVALID_DESIGN", message);
}

function positiveInt(value, name) {
  if (!/^[1-9]\d*$/.test(String(value ?? ""))) {
    throw invalid(`${name} phải là số nguyên dương.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > 2147483647) {
    throw invalid(`${name} vượt phạm vi hỗ trợ.`);
  }
  return parsed;
}

function canvasJson(value) {
  let serialized;
  if (typeof value === "string") {
    serialized = value;
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    serialized = JSON.stringify(value);
  } else {
    throw invalid("canvas_json phải là JSON của Konva Stage.");
  }

  if (Buffer.byteLength(serialized, "utf8") > MAX_CANVAS_BYTES) {
    throw invalid("canvas_json vượt giới hạn 512 KiB.");
  }

  let parsed;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw invalid("canvas_json không phải JSON hợp lệ.");
  }
  if (
    !parsed ||
    Array.isArray(parsed) ||
    parsed.className !== "Stage" ||
    !parsed.attrs ||
    typeof parsed.attrs !== "object" ||
    Array.isArray(parsed.attrs) ||
    !Array.isArray(parsed.children)
  ) {
    throw invalid("canvas_json phải chứa một Konva Stage có attrs và children.");
  }
  return serialized;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function validPng(buffer) {
  if (
    buffer.length < 45 ||
    !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
  ) return false;

  let offset = PNG_SIGNATURE.length;
  let chunkIndex = 0;
  let hasImageData = false;
  let hasEnd = false;
  while (offset < buffer.length) {
    if (offset + 12 > buffer.length) return false;
    const dataLength = buffer.readUInt32BE(offset);
    const chunkEnd = offset + dataLength + 12;
    if (chunkEnd > buffer.length) return false;
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    if (!/^[A-Za-z]{4}$/.test(type)) return false;
    if (crc32(buffer.subarray(offset + 4, offset + 8 + dataLength))
      !== buffer.readUInt32BE(offset + 8 + dataLength)) return false;

    if (chunkIndex === 0 && (type !== "IHDR" || dataLength !== 13)) return false;
    if (type === "IHDR" && chunkIndex !== 0) return false;
    if (type === "IDAT") hasImageData = true;
    if (type === "IEND") {
      if (dataLength !== 0 || !hasImageData) return false;
      hasEnd = true;
      offset = chunkEnd;
      break;
    }
    offset = chunkEnd;
    chunkIndex += 1;
  }
  return hasEnd && offset === buffer.length;
}

function pngBuffer(value, name) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw invalid(`${name} phải là chuỗi base64 PNG.`);

  const match = /^(?:data:image\/png;base64,)?([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw invalid(`${name} phải là PNG base64.`);
  const encoded = match[1];
  const buffer = Buffer.from(encoded, "base64");
  if (
    buffer.length === 0 ||
    buffer.length > MAX_IMAGE_BYTES ||
    buffer.toString("base64") !== encoded ||
    !validPng(buffer)
  ) {
    throw invalid(`${name} không phải PNG hợp lệ hoặc vượt giới hạn 1.2 MiB.`);
  }
  return buffer;
}

function createDesign(input = {}) {
  const body = input.body || {};
  const productId = positiveInt(body.product_id, "product_id");
  if (productId === 8) {
    throw new AppError(400, "DESIGN_COMBO_REQUIRED", "Sản phẩm combo cần tạo đủ hai thiết kế thành phần.");
  }
  if (productId > 8) throw invalid("product_id không tồn tại trong danh mục hiện tại.");
  if (typeof body.template_id !== "string" || !/^[A-Za-z0-9_-]{1,50}$/.test(body.template_id)) {
    throw invalid("template_id phải dài 1–50 ký tự và chỉ gồm chữ, số, gạch ngang hoặc gạch dưới.");
  }
  return {
    productId,
    templateId: body.template_id,
    canvasJson: canvasJson(body.canvas_json),
    preview: pngBuffer(body.preview_base64, "preview_base64"),
    png: pngBuffer(body.png_base64, "png_base64"),
  };
}

function updateDesign(input = {}) {
  const body = input.body || {};
  for (const immutable of ["user_id", "product_id", "template_id", "combo_group_id"]) {
    if (Object.hasOwn(body, immutable)) {
      throw invalid(`${immutable} không thể thay đổi khi cập nhật phiên bản.`);
    }
  }
  return {
    designId: positiveInt(input.params?.designId, "design_id"),
    canvasJson: canvasJson(body.canvas_json),
    preview: pngBuffer(body.preview_base64, "preview_base64"),
    png: pngBuffer(body.png_base64, "png_base64"),
  };
}

function getDesign(input = {}) {
  return { designId: positiveInt(input.params?.designId, "design_id") };
}

function getDesignAsset(input = {}) {
  const kind = input.params?.kind;
  if (kind !== "preview" && kind !== "png") throw invalid("Loại ảnh thiết kế không hợp lệ.");
  return {
    designId: positiveInt(input.params?.designId, "design_id"),
    versionNumber: positiveInt(input.params?.versionNumber, "version_number"),
    kind,
  };
}

module.exports = { createDesign, updateDesign, getDesign, getDesignAsset };
