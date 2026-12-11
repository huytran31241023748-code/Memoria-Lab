const service = require("../../services/auth/profile.service");
const { createController } = require("../../utils/create-controller");
const { readSessionCookieConfig, clearSessionCookie } = require('../../utils/auth/session-cookie');
module.exports = {
  async getProfile(req, res) {
    const data = await service.getProfile({ user: req.user, auth: req.auth });
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data });
  },
  updateProfile: createController(service.updateProfile),
  async changePassword(req, res) {
    const config = readSessionCookieConfig();
    const data = await service.changePassword({ user: req.user, auth: req.auth, body: req.body });
    clearSessionCookie(res, config);
    res.json({ success: true, data });
  },
};
