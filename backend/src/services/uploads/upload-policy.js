// Giới hạn dung lượng tệp nguồn và tệp in.
const MAX_SOURCE_BYTES = 10_000_000;
const MAX_PRINT_BYTES = 20_971_520;
// Các định dạng ảnh được phép tải lên và xuất ra
const SOURCE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const OUTPUT_TYPES = new Set(["image/png"]);
// Các trạng thái hợp lệ của tệp trong hệ thống.
const FILE_STATUSES = new Set(["pending", "verifying", "unavailable", "processing", "ready", "failed", "deleted"]);
// Các mục đích sử dụng tệp được hỗ trợ.
const FILE_PURPOSES = new Set(["source", "preview", "print", "share_copy", "music", "avatar"]);

// Tạo tiền tố khóa lưu trữ ảnh kỷ niệm trên R2.
function memoryPhotoPrefix(memoryId, staging = false) {
  return `share_copy/${staging ? "staging/" : ""}${memoryId}/`;
}

module.exports = {
  MAX_SOURCE_BYTES,
  MAX_PRINT_BYTES,
  SOURCE_TYPES,
  OUTPUT_TYPES,
  FILE_STATUSES,
  FILE_PURPOSES,
  memoryPhotoPrefix,
};
