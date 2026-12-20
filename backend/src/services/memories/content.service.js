const { AppError } = require("../../utils/app-error");
const atomic = require("../../models/orders/atomic.model");
const accounts = require("../../models/auth/account.model");
const model = require("../../models/memories/memory.model");
const files = require("../../models/uploads/file.model");
const input = require("../../validators/memories/content.validator");
const qrInput = require("../../validators/memories/qr-code.validator");
const { buildShareUrl } = require("./qr-code.service");
const uploads = require("../uploads/receive.service");
const storage = require("../uploads/r2-storage.service");
const { MAX_SOURCE_BYTES, memoryPhotoPrefix } = require("../uploads/upload-policy");

const notFound = () => new AppError(404, "MEMORY_NOT_FOUND", "Không tìm thấy trang kỷ niệm của đơn hàng.");
const expired = () => new AppError(409, "MEMORY_EXPIRED", "Trang kỷ niệm đã hết hạn hoặc bị khóa.");

// Kiểm tra quyền trên dòng đơn và trạng thái thanh toán trước khi đọc hoặc sửa nội dung riêng.
async function requirePaidMemory(criteria, transaction) {
  const memory = await model.findOwnedMemory(criteria, transaction);
  if (!memory) throw notFound();
  if (memory.order_status === "cancelled" || memory.locked_reason === "order_cancelled") {
    throw new AppError(409, "MEMORY_ORDER_CANCELLED", "Đơn hàng đã bị hủy.");
  }
  if (memory.payment_status !== "paid") {
    throw new AppError(409, "MEMORY_PAYMENT_REQUIRED", "Trang kỷ niệm mở sau khi đơn được thanh toán.");
  }
  return memory;
}

function requireEditable(memory) {
  if (memory.is_expired || memory.locked_reason === "expired") throw expired();
}

function editorView(memory, photos) {
  const base = `/api/memories/editor/${memory.order_item_id}`;
  const locked = memory.is_expired || memory.locked_reason === "expired";
  return {
    memory_id: memory.memory_id,
    order_item_id: memory.order_item_id,
    order_code: memory.order_code,
    product_name: memory.product_name_snapshot,
    has_content: Boolean(memory.title || memory.message || photos.length),
    title: memory.title,
    message: memory.message,
    share_status: locked ? "disabled" : memory.share_status,
    locked_reason: locked ? "expired" : memory.locked_reason,
    expires_at: memory.expires_at,
    share_url: buildShareUrl(memory.public_code),
    qr_image_url: `${base}/qr`,
    photos: photos.map(({ file_id, sort_no }) => ({ file_id, sort_no, url: `${base}/photos/${file_id}` })),
  };
}

async function getEditorMemory(command) {
  const criteria = input.getEditorMemory(command);
  return atomic.runAtomic(command.transaction, async (transaction) => {
    const memory = await requirePaidMemory(criteria, transaction);
    const photos = await model.findPhotos({ memoryId: memory.memory_id }, transaction);
    return editorView(memory, photos);
  });
}

// Giữ nội dung và danh sách ảnh trong cùng giao dịch. Ảnh đã gắn có thể giữ lại, ảnh mới phải là bản chia sẻ hợp lệ của trang này.
async function save(command, data) {
  return atomic.runAtomic(command.transaction, async (transaction) => {
    const memory = await requirePaidMemory(data, transaction);
    if (memory.order_item_id !== data.orderItemId) throw notFound();
    requireEditable(memory);
    const memoryId = memory.memory_id;
    const photosAlreadyAttached = await model.findPhotos({ memoryId }, transaction);
    for (const photo of data.photos) {
      const file = await files.findOwnedFile({
        fileId: photo.file_id, userId: data.userId, purposes: ["share_copy"], statuses: ["ready"],
      }, transaction);
      const retained = photosAlreadyAttached.some(({ file_id }) => file_id === photo.file_id);
      if (!file || (!retained && !file.storage_key.startsWith(memoryPhotoPrefix(memoryId)))) {
        throw new AppError(400, "MEMORY_PHOTO_INVALID", "Ảnh chưa sẵn sàng hoặc không thuộc trang kỷ niệm này.");
      }
    }
    await model.saveMemory({ ...data, memoryId }, transaction);
    return editorView({ ...memory, title: data.title, message: data.message }, data.photos);
  });
}

// Bật chia sẻ dựa trên nội dung đã lưu. Trang bị khóa hoặc hết hạn sẽ không bật lại theo yêu cầu này.
async function setSharing(command, data) {
  return atomic.runAtomic(command.transaction, async (transaction) => {
    // Khóa hồ sơ trước khi bật chia sẻ để thao tác xóa thấy trạng thái mới nhất.
    if (data.status === "active") await accounts.lockActiveCustomer(data.userId, transaction);
    const memory = await requirePaidMemory(data, transaction);
    requireEditable(memory);
    const photos = await model.findPhotos({ memoryId: memory.memory_id }, transaction);
    if (data.status === "active" && !memory.title && !memory.message && !photos.length) {
      throw new AppError(409, "MEMORY_CONTENT_REQUIRED", "Lưu nội dung trước khi bật chia sẻ.");
    }
    const state = await model.setShareStatus(data, transaction);
    if (!state) throw expired();
    return editorView({ ...memory, ...state }, photos);
  });
}

async function createMemory(command) {
  return save(command, input.createMemory(command));
}

async function updateMemory(command) {
  const data = input.updateMemory(command);
  return data.status ? setSharing(command, data) : save(command, data);
}

async function disableMemory(command) {
  return setSharing(command, input.disableMemory(command));
}

// Dùng nghiệp vụ tải tệp chung nhưng cố định mục đích và phạm vi lưu theo trang kỷ niệm.
async function receiveMemoryPhoto(command) {
  const memory = await requirePaidMemory(input.getEditorMemory(command));
  requireEditable(memory);
  return uploads.receiveUpload(command, { purpose: "share_copy", memoryId: memory.memory_id });
}

async function completeMemoryPhoto(command) {
  const memory = await requirePaidMemory(input.getEditorMemory(command));
  requireEditable(memory);
  return uploads.completeUpload(command, { purpose: "share_copy", memoryId: memory.memory_id });
}

// Chỉ mở luồng tệp sau khi xác nhận chủ đơn và ảnh thực sự nằm trong danh sách của trang.
async function getOwnerPhoto(command) {
  const fileId = input.readId(command.params?.fileId);
  const photo = await atomic.runAtomic(command.transaction, async (transaction) => {
    const memory = await requirePaidMemory(input.getEditorMemory(command), transaction);
    const photos = await model.findPhotos({ memoryId: memory.memory_id }, transaction);
    return photos.find(({ file_id }) => file_id === fileId);
  });
  if (!photo) throw notFound();
  const image = await storage.readObjectStream({ storageKey: photo.storage_key, maxBytes: MAX_SOURCE_BYTES });
  return { ...image, mimeType: photo.mime_type };
}

async function getOwnerQrCode(command) {
  const memory = await requirePaidMemory(qrInput.createMemoryQr(command));
  return memory.public_code;
}

module.exports = {
  getEditorMemory, createMemory, updateMemory, disableMemory,
  receiveMemoryPhoto, completeMemoryPhoto, getOwnerPhoto, getOwnerQrCode,
};
