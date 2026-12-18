const { AppError } = require('../../utils/app-error');
const uploads = require('../uploads/receive.service');
const storage = require('../uploads/r2-storage.service');
const avatars = require('../../models/auth/avatar.model');
const validator = require('../../validators/uploads/receive.validator');

function onlyFields(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || Object.keys(body).some(key => !fields.includes(key))) {
    throw new AppError(400, 'UPLOAD_INPUT_INVALID', 'Thông tin ảnh đại diện không hợp lệ.');
  }
}
async function readAvatar(command) {
  const file = await avatars.findAvatar(command.user.id);
  if (!file) return { file_id: null, url: null, expires_at: null };
  const signed = await storage.createReadUrl({ storageKey: file.storage_key });
  return { file_id: file.file_id, url: signed.url, expires_at: signed.expiresAt };
}
async function startAvatarUpload(command) {
  onlyFields(command.body, ['mime_type', 'size_bytes']);
  return uploads.receiveUpload({ ...command, body: { ...command.body, purpose: 'source' } }, { purpose: 'avatar' });
}
async function completeAvatarUpload(command) {
  onlyFields(command.body, []);
  const { fileId } = validator.completeUpload(command);
  await uploads.completeUpload(command, { purpose: 'avatar' });
  if (!await avatars.setAvatar(command.user.id, fileId)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Không tìm thấy ảnh đại diện.');
  }
  // Lưu thành công không phụ thuộc việc tạo URL đọc sau đó; giao diện đọc lại riêng.
  return { file_id: fileId, avatarChanged: true };
}
async function removeAvatar(command) {
  if (!await avatars.removeAvatar(command.user.id)) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập lại.');
  }
  return { avatarChanged: true, file_id: null };
}
module.exports = { readAvatar, startAvatarUpload, completeAvatarUpload, removeAvatar };
