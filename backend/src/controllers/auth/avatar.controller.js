const { createController } = require('../../utils/create-controller');
const service = require('../../services/auth/avatar.service');
module.exports = {
  readAvatar: createController(service.readAvatar),
  startAvatarUpload: createController(service.startAvatarUpload),
  completeAvatarUpload: createController(service.completeAvatarUpload),
};
