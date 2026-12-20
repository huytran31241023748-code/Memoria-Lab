const { PNG } = require("pngjs");
const qrcode = require("qrcode-generator");
const { buildShareUrl } = require("../memories/qr-code.service");
const { AppError } = require("../../utils/app-error");

const { SP7_MIN_QR_SIDE } = require("../../validators/designs/persistence.validator");

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Gắn thông số mật độ 300 ppi vào PNG thành phẩm để phần mềm in đọc đúng tỷ lệ.
function withPrintResolution(buffer) {
  const type = Buffer.from("pHYs");
  const data = Buffer.alloc(9);
  data.writeUInt32BE(11811, 0);
  data.writeUInt32BE(11811, 4);
  data[8] = 1;
  const chunk = Buffer.alloc(21);
  chunk.writeUInt32BE(data.length, 0);
  type.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 17)), 17);
  let offset = 8;
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    if (buffer.toString("ascii", offset + 4, offset + 8) === "IDAT") {
      return Buffer.concat([buffer.subarray(0, offset), chunk, buffer.subarray(offset)]);
    }
    offset += length + 12;
  }
  throw new AppError(422, "PRINT_PNG_INVALID", "Không tạo được PNG in hợp lệ.");
}

// Vùng QR tính theo điểm ảnh của PNG in và phải nằm trọn trong ảnh. Dùng vùng đã khóa của đúng mẫu SP7.
function composeQrPrint({ pngBuffer, publicCode, zone }) {
  if (!zone || zone.enabled !== true || zone.locked !== true) {
    throw new AppError(422, "PRINT_QR_ZONE_INVALID", "Thiết kế SP7 thiếu vùng QR cố định.");
  }
  const image = PNG.sync.read(pngBuffer);
  const x = Math.round(zone.x);
  const y = Math.round(zone.y);
  const width = Math.round(zone.width);
  const height = Math.round(zone.height);
  if ([x, y, width, height].some((value) => !Number.isSafeInteger(value))
    || x < 0 || y < 0
    || x + width > image.width || y + height > image.height) {
    throw new AppError(422, "PRINT_QR_ZONE_OUT_OF_BOUNDS", "Vùng QR không khớp kích thước PNG in.");
  }
  if (Math.min(width, height) < SP7_MIN_QR_SIDE) {
    throw new AppError(422, "PRINT_QR_ZONE_TOO_SMALL", "Vùng QR không đủ kích thước để in.");
  }
  const qr = qrcode(0, "M");
  qr.addData(buildShareUrl(publicCode));
  qr.make();
  const count = qr.getModuleCount();
  // Chừa bốn ô trắng mỗi phía để thiết bị nhận diện mã. Căn phần mã đã tính cả lề vào giữa vùng in.
  const moduleSize = Math.floor(Math.min(width, height) / (count + 8));
  if (moduleSize < 1) throw new AppError(422, "PRINT_QR_ZONE_TOO_SMALL", "Vùng QR không đủ kích thước để in.");
  const side = (count + 8) * moduleSize;
  const left = x + Math.floor((width - side) / 2);
  const top = y + Math.floor((height - side) / 2);
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      const offset = (py * image.width + px) * 4;
      image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = 255;
      image.data[offset + 3] = 255;
    }
  }
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!qr.isDark(row, col)) continue;
      for (let py = top + (row + 4) * moduleSize; py < top + (row + 5) * moduleSize; py += 1) {
        for (let px = left + (col + 4) * moduleSize; px < left + (col + 5) * moduleSize; px += 1) {
          const offset = (py * image.width + px) * 4;
          image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = 0;
          image.data[offset + 3] = 255;
        }
      }
    }
  }
  return withPrintResolution(PNG.sync.write(image));
}

module.exports = { composeQrPrint };
