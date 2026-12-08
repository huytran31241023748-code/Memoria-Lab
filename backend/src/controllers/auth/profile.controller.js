const service = require("../../services/auth/profile.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  async getProfile(req, res) {
    const data = await service.getProfile({ user: req.user, auth: req.auth });
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data });
  },
  updateProfile: createController(service.updateProfile),
};
