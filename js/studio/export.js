const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const PIXELS_PER_METER_300_PPI = 11811;
const MAX_PRINT_PNG_BYTES = 20 * 1024 * 1024;

async function decodePng(blob) {
  if (typeof globalThis.createImageBitmap === "function") return globalThis.createImageBitmap(blob);
  const image = new Image();
  const url = URL.createObjectURL(blob);
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Không thể đọc PNG vừa xuất."));
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function resizePng(blob, width, height) {
  const image = await decodePng(blob);
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  const context = output.getContext("2d");
  if (!context) throw new Error("Không thể chuẩn hóa kích thước PNG.");
  context.drawImage(image, 0, 0, width, height);
  image.close?.();
  return new Promise((resolve, reject) => {
    output.toBlob((result) => {
      if (!result || result.type !== "image/png") {
        reject(new Error("Không thể tạo tệp PNG để tải xuống."));
        return;
      }
      resolve(result);
    }, "image/png");
  });
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const typeBytes = new TextEncoder().encode(type);
  const chunk = new Uint8Array(data.length + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  view.setUint32(chunk.length - 4, crc32(chunk.subarray(4, chunk.length - 4)));
  return chunk;
}

export async function add300PpiMetadata(blob) {
  if (!(blob instanceof Blob) || blob.type !== "image/png") throw new TypeError("Chỉ hỗ trợ xuất PNG.");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (bytes.length < 33 || !PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) {
    throw new Error("Ảnh xuất ra không phải PNG hợp lệ.");
  }
  let offset = 8;
  const chunks = [];
  let hasPhysicalResolution = false;
  while (offset + 12 <= bytes.length) {
    const view = new DataView(bytes.buffer, bytes.byteOffset + offset, 4);
    const length = view.getUint32(0);
    const end = offset + length + 12;
    if (end > bytes.length) throw new Error("Tệp PNG xuất ra bị hỏng.");
    const type = new TextDecoder().decode(bytes.subarray(offset + 4, offset + 8));
    if (type !== "pHYs") chunks.push(bytes.slice(offset, end));
    else hasPhysicalResolution = true;
    offset = end;
    if (type === "IEND") break;
  }
  if (offset !== bytes.length) throw new Error("Cấu trúc PNG xuất ra không hoàn chỉnh.");
  if (hasPhysicalResolution) {
    throw new Error("PNG đã có metadata độ phân giải; không thể ghi đè an toàn.");
  }
  const resolution = new Uint8Array(9);
  const resolutionView = new DataView(resolution.buffer);
  resolutionView.setUint32(0, PIXELS_PER_METER_300_PPI);
  resolutionView.setUint32(4, PIXELS_PER_METER_300_PPI);
  resolution[8] = 1;
  const output = new Blob([PNG_SIGNATURE, chunks[0], createChunk("pHYs", resolution), ...chunks.slice(1)], { type: "image/png" });
  if (output.size > MAX_PRINT_PNG_BYTES) {
    throw new RangeError("PNG vượt giới hạn 20 MiB. Hãy giảm số ảnh hoặc thử xuất lại.");
  }
  return output;
}

export async function exportStudioPng({ canvas, product }) {
  const dataUrl = await canvas.exportDataUrl(2);
  return exportStudioPngFromDataUrl(dataUrl, product);
}

export function captureStudioExportDataUrls(canvas) {
  const previewDataUrl = canvas.exportDataUrl(1);
  const printDataUrl = canvas.exportDataUrl(2);
  return Promise.all([previewDataUrl, printDataUrl]);
}

async function exportStudioPngFromDataUrl(dataUrl, product) {
  const source = await fetch(dataUrl);
  if (!source.ok) throw new Error("Không thể tạo dữ liệu PNG từ canvas.");
  const sourceBlob = await source.blob();
  const normalizedBlob = await resizePng(sourceBlob, product.width, product.height);
  const blob = await add300PpiMetadata(normalizedBlob);
  const bytes = new Uint8Array(await blob.slice(0, 24).arrayBuffer());
  const width = new DataView(bytes.buffer).getUint32(16);
  const height = new DataView(bytes.buffer).getUint32(20);
  if (width !== product.width || height !== product.height) {
    throw new Error(`Kích thước PNG sai: cần ${product.width} × ${product.height}px, nhận ${width} × ${height}px.`);
  }
  return blob;
}

export async function captureStudioExportFiles({ canvas, product }) {
  const [previewDataUrl, printDataUrl] = await captureStudioExportDataUrls(canvas);
  const [previewResponse, printBlob] = await Promise.all([
    fetch(previewDataUrl),
    exportStudioPngFromDataUrl(printDataUrl, product),
  ]);
  if (!previewResponse.ok) throw new Error("Không thể tạo ảnh preview từ canvas.");
  const previewBlob = await previewResponse.blob();
  if (previewBlob.type !== "image/png" || previewBlob.size < 1 || previewBlob.size > MAX_PRINT_PNG_BYTES) {
    throw new Error("Ảnh preview không hợp lệ hoặc vượt giới hạn 20 MiB.");
  }
  return { preview: previewBlob, print: printBlob };
}
