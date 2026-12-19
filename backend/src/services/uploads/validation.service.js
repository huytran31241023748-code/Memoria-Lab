const { fileTypeFromBuffer } = require("file-type");
const { imageSize } = require("image-size");
const { AppError } = require("../../utils/app-error");
const {
  MAX_SOURCE_BYTES,
  MAX_PRINT_BYTES,
  SOURCE_TYPES,
  OUTPUT_TYPES,
} = require("./upload-policy");

// Chữ ký PNG và giá trị quy đổi độ phân giải 300 ppi sang pixel/mét.
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PIXELS_PER_METER_300_PPI = 11811;


// Tính CRC32 để kiểm tra tính toàn vẹn của chunk PNG
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Đọc metadata độ phân giải từ chunk pHYs của ảnh PNG
function readPrintResolution(buffer) {
  if (buffer.length < PNG_SIGNATURE.length || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
  let offset = 8;
  let sawImageData = false;
  let sawEnd = false;
  let resolution = null;
  // Duyệt các chunk PNG và kiểm tra cấu trúc dữ liệu.
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const chunkEnd = offset + length + 12;
    if (chunkEnd > buffer.length) return null;
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    if (type === "IDAT") sawImageData = true;
    if (type === "pHYs") {
      if (resolution || sawImageData || length !== 9) return null;
      const checksum = crc32(buffer.subarray(offset + 4, offset + 8 + length));
      if (checksum !== buffer.readUInt32BE(offset + 8 + length)) return null;
      resolution = {
        x: buffer.readUInt32BE(offset + 8),
        y: buffer.readUInt32BE(offset + 12),
        unit: buffer[offset + 16],
      };
    }
    offset = chunkEnd;
    if (type === "IEND") {
      sawEnd = true;
      break;
    }
  }
   // Chỉ chấp nhận PNG có cấu trúc hoàn chỉnh và chunk kết thúc hợp lệ.
  if (offset !== buffer.length || !sawEnd) return null;
  return resolution;
}

// Kiểm tra định dạng, dung lượng, kích thước và metadata của tệp ảnh.
async function validateFileContent(command) {
  const input = require("../../validators/uploads/validation.validator").validateFileContent(command);
  const isPhoto = ["source", "avatar", "share_copy"].includes(input.purpose);
  const maxBytes = isPhoto ? MAX_SOURCE_BYTES : MAX_PRINT_BYTES;
  const purposeTypes = isPhoto ? SOURCE_TYPES : OUTPUT_TYPES;
  // Kiểm tra giới hạn dung lượng theo mục đích sử dụng.
  if (input.buffer.length < 1 || input.buffer.length > maxBytes) {
    throw new AppError(413, "UPLOAD_SIZE_INVALID", isPhoto
      ? "Ảnh nguồn phải lớn hơn 0 và không vượt quá 10 MB."
      : "Ảnh PNG xuất phải lớn hơn 0 và không vượt quá 20 MiB.");
  }

  // Nhận diện định dạng thực tế từ nội dung tệp.
  const detected = await fileTypeFromBuffer(input.buffer);
  if (!detected || !purposeTypes.has(detected.mime)) {
    throw new AppError(415, "UPLOAD_TYPE_UNSUPPORTED", isPhoto
      ? "Nội dung file không phải ảnh JPEG, PNG hoặc WebP hợp lệ."
      : "Ảnh xuất phải là PNG hợp lệ.");
  }
  // Đối chiếu định dạng thực tế với định dạng đã khai báo.
  if (detected.mime !== input.expectedMimeType) {
    throw new AppError(415, "UPLOAD_TYPE_MISMATCH", "Loại ảnh thực tế không khớp với loại đã khai báo.");
  }
  // Đọc và kiểm tra chiều rộng, chiều cao của ảnh.
  let dimensions;
  try {
    dimensions = imageSize(input.buffer);
  } catch {
    throw new AppError(415, "UPLOAD_IMAGE_INVALID", "Ảnh không hợp lệ hoặc không đọc được kích thước.");
  }
  if (!Number.isSafeInteger(dimensions.width) || dimensions.width < 1 ||
      !Number.isSafeInteger(dimensions.height) || dimensions.height < 1) {
    throw new AppError(415, "UPLOAD_IMAGE_INVALID", "Kích thước ảnh không hợp lệ.");
  }
   // Yêu cầu tệp in PNG có metadata độ phân giải đúng 300 ppi.
  if (input.purpose === "print") {
    const resolution = readPrintResolution(input.buffer);
    if (!resolution || resolution.x !== PIXELS_PER_METER_300_PPI
      || resolution.y !== PIXELS_PER_METER_300_PPI || resolution.unit !== 1) {
      throw new AppError(422, "UPLOAD_PRINT_METADATA_INVALID", "PNG in phải có metadata hợp lệ 300 ppi.");
    }
  }
  // Trả về thông tin tệp sau khi xác minh hợp lệ.
  return {
    mimeType: detected.mime,
    sizeBytes: input.buffer.length,
    width: dimensions.width,
    height: dimensions.height,
  };
}
module.exports = { validateFileContent, readPrintResolution };
