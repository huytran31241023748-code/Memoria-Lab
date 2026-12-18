const { createController } = require('../../utils/create-controller');
const service = require('../../services/auth/avatar.service');
module.exports = {
  readAvatar: createController(service.readAvatar),
  removeAvatar: createController(service.removeAvatar),
  startAvatarUpload: createController(service.startAvatarUpload),
  completeAvatarUpload: createController(service.completeAvatarUpload),
};
