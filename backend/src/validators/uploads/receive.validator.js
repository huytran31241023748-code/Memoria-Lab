const { AppError } = require("../../utils/app-error");

// Quy định định dạng và dung lượng tối đa cho từng nhóm file.
const SOURCE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SOURCE_BYTES = 10_000_000;
const OUTPUT_TYPES = new Set(["image/png"]);
const MAX_OUTPUT_BYTES = 20_971_520;

// Tạo lỗi đầu vào với mã lỗi và thông báo tương ứng.
function invalid(code, message) {
  return new AppError(400, code, message);
}

// Kiểm tra thông tin file trước khi tạo yêu cầu tải lên.
function receiveUpload(input, { allowShareCopy = false } = {}) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("UPLOAD_INPUT_INVALID", "Thiếu thông tin file cần tải lên.");
  }
  // Giới hạn mục đích tải lên theo quyền cho phép.
  const purposes = allowShareCopy ? ["share_copy"] : ["source", "preview", "print"];
  if (!purposes.includes(body.purpose)) {
    throw invalid("UPLOAD_PURPOSE_INVALID", "Loại file tải lên không hợp lệ.");
  }
  // Phân loại file ảnh nguồn và file ảnh xuất để áp dụng định dạng tương ứng.
  const isPhoto = ["source", "share_copy"].includes(body.purpose);
  const allowedTypes = isPhoto ? SOURCE_TYPES : OUTPUT_TYPES;
  if (typeof body.mime_type !== "string" || !allowedTypes.has(body.mime_type)) {
    throw invalid("UPLOAD_TYPE_UNSUPPORTED", isPhoto
      ? "Chỉ nhận ảnh JPEG, PNG hoặc WebP."
      : "Ảnh xuất phải là PNG.");
  }
  // Kiểm tra dung lượng file theo từng nhóm.
  const maxBytes = isPhoto ? MAX_SOURCE_BYTES : MAX_OUTPUT_BYTES;
  if (!Number.isSafeInteger(body.size_bytes) || body.size_bytes < 1 || body.size_bytes > maxBytes) {
    throw invalid("UPLOAD_SIZE_INVALID", isPhoto
      ? "Ảnh phải lớn hơn 0 và không vượt quá 10 MB."
      : "Ảnh PNG xuất phải lớn hơn 0 và không vượt quá 20 MiB.");
  }
  return {
    purpose: body.purpose,
    mimeType: body.mime_type,
    sizeBytes: body.size_bytes,
  };
}

// Kiểm tra và chuẩn hóa mã file từ tham số URL khi hoàn tất tải lên.
function completeUpload(input) {
  const rawId = input?.params?.fileId;
  const fileId = typeof rawId === "string" && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
  if (!Number.isSafeInteger(fileId) || fileId < 1 || fileId > 2_147_483_647) {
    throw invalid("FILE_ID_INVALID", "Mã file không hợp lệ.");
  }
  return { fileId };
}

module.exports = {
  receiveUpload,
  completeUpload,
  MAX_SOURCE_BYTES,
  MAX_OUTPUT_BYTES,
  SOURCE_TYPES,
  OUTPUT_TYPES,
};
