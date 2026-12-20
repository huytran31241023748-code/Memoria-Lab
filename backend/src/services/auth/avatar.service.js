const { AppError } = require('../../utils/app-error');
const uploads = require('../uploads/receive.service');
const storage = require('../uploads/r2-storage.service');
const avatars = require('../../models/auth/avatar.model');
const validator = require('../../validators/uploads/receive.validator');

// Từ chối trường ngoài danh sách cho phép ở từng bước tải ảnh.
function onlyFields(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || Object.keys(body).some(key => !fields.includes(key))) {
    throw new AppError(400, 'UPLOAD_INPUT_INVALID', 'Thông tin ảnh đại diện không hợp lệ.');
  }
}
// Cấp đường dẫn đọc tạm thời cho ảnh hiện tại hoặc trả thông tin trống nếu chưa có ảnh.
async function readAvatar(command) {
  const file = await avatars.findAvatar(command.user.id);
  if (!file) return { file_id: null, url: null, expires_at: null };
  const signed = await storage.createReadUrl({ storageKey: file.storage_key });
  return { file_id: file.file_id, url: signed.url, expires_at: signed.expiresAt };
}
// Máy chủ tự ấn định mục đích tệp là ảnh đại diện khi cấp quyền tải lên.
async function startAvatarUpload(command) {
  onlyFields(command.body, ['mime_type', 'size_bytes']);
  return uploads.receiveUpload({ ...command, body: { ...command.body, purpose: 'source' } }, { purpose: 'avatar' });
}
// Xác thực tệp đã tải xong trước khi gắn mã tệp vào hồ sơ chủ phiên.
async function completeAvatarUpload(command) {
  onlyFields(command.body, []);
  const { fileId } = validator.completeUpload(command);
  await uploads.completeUpload(command, { purpose: 'avatar' });
  if (!await avatars.setAvatar(command.user.id, fileId)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Không tìm thấy ảnh đại diện.');
  }
  // Đã lưu ảnh thành công. Đường dẫn đọc sẽ được cấp riêng khi giao diện tải lại ảnh.
  return { file_id: fileId, avatarChanged: true };
}
// Gỡ liên kết ảnh của chủ phiên để giao diện quay về ảnh mặc định.
async function removeAvatar(command) {
  if (!await avatars.removeAvatar(command.user.id)) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập lại.');
  }
  return { avatarChanged: true, file_id: null };
}
module.exports = { readAvatar, startAvatarUpload, completeAvatarUpload, removeAvatar };
