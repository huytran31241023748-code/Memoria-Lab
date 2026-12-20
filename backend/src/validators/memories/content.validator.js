const { AppError } = require("../../utils/app-error");

const invalid = () => new AppError(400, "MEMORY_INPUT_INVALID", "Thông tin trang kỷ niệm không hợp lệ.");

function readId(value) {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw invalid();
  return id;
}

function userId(command) {
  if (!Number.isInteger(command?.user?.id) || command.user.id < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  return command.user.id;
}

function getEditorMemory(command) {
  return { userId: userId(command), orderItemId: readId(command.params?.orderItemId) };
}

// Nội dung lưu gồm ảnh có thứ tự liên tiếp. Một ID ảnh chỉ được xuất hiện một lần và không được gửi kèm trạng thái chia sẻ.
function createMemory(command) {
  const body = command.body;
  if (!body || typeof body.title !== "string" || typeof body.message !== "string"
    || !Array.isArray(body.photos) || body.photos.length > 10) throw invalid();
  const title = body.title.trim();
  if (!title || title.length > 120 || body.message.length > 500 || body.share_status !== undefined) throw invalid();
  const photos = body.photos.map((photo) => ({ file_id: readId(photo?.file_id), sort_no: readId(photo?.sort_no) }));
  photos.sort((a, b) => a.sort_no - b.sort_no);
  if (new Set(photos.map((photo) => photo.file_id)).size !== photos.length
    || photos.some((photo, index) => photo.sort_no !== index + 1)) throw invalid();
  return { userId: userId(command), orderItemId: readId(body.order_item_id), title, message: body.message, photos };
}

// Bật chia sẻ là yêu cầu riêng, chỉ nhận trường trạng thái. Các yêu cầu còn lại được kiểm tra như cập nhật nội dung.
function updateMemory(command) {
  const id = readId(command.params?.memoryId);
  if (command.body?.share_status === "active" && Object.keys(command.body).length === 1) {
    return { userId: userId(command), memoryId: id, status: "active" };
  }
  return { ...createMemory(command), memoryId: id };
}

function disableMemory(command) {
  return { userId: userId(command), memoryId: readId(command.params?.memoryId), status: "disabled" };
}

module.exports = { readId, getEditorMemory, createMemory, updateMemory, disableMemory };
