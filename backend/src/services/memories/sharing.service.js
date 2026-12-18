const model = require("../../models/memories/share.model");
const { getSharedMemory: readCode, unavailable } = require("../../validators/memories/sharing.validator");
const storage = require("../uploads/r2-storage.service");
const { MAX_SOURCE_BYTES } = require("../uploads/upload-policy");

// Chỉ trả dữ liệu công khai và tạo đường dẫn ảnh qua API kiểm tra chia sẻ.
async function getSharedMemory(command) {
  const { shareCode } = readCode(command);
  const rows = await model.findSharedContent({ shareCode });
  if (!rows.length) throw unavailable();
  const { title, message } = rows[0];
  return { title, message, photos: rows.filter(({ file_id }) => file_id !== null).map(({ file_id, sort_no }) => ({
    sort_no, url: `/api/memories/shared/${shareCode}/photos/${file_id}`,
  })) };
}

// Kiểm tra ảnh thuộc đúng trang đang chia sẻ trước khi mở luồng đọc từ R2.
async function getSharedPhoto(command) {
  const { shareCode } = readCode(command);
  const raw = command.params?.fileId;
  const fileId = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : null;
  if (!Number.isInteger(fileId) || fileId < 1 || fileId > 2_147_483_647) throw unavailable();
  const [file] = await model.findSharedContent({ shareCode, fileId });
  if (!file) throw unavailable();
  const image = await storage.readObjectStream({ storageKey: file.storage_key, maxBytes: MAX_SOURCE_BYTES });
  return { ...image, mimeType: file.mime_type };
}

module.exports = { getSharedMemory, getSharedPhoto };
