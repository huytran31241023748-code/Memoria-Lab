const { createController } = require('../../utils/create-controller');
const service = require('../../services/auth/avatar.service');
module.exports = {
  // Đọc và gỡ ảnh hiện tại theo tài khoản trong phiên.
  readAvatar: createController(service.readAvatar),
  removeAvatar: createController(service.removeAvatar),
  // Cấp quyền tải lên trước, chỉ gắn tệp vào hồ sơ sau khi xác nhận ảnh hợp lệ.
  startAvatarUpload: createController(service.startAvatarUpload),
  completeAvatarUpload: createController(service.completeAvatarUpload),
};
