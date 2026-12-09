const service = require("../../services/auth/password-reset.service");
const { readSessionCookieConfig, clearSessionCookie } = require('../../utils/auth/session-cookie');
module.exports = {
  async requestPasswordReset(req, res) {
    const data = await service.requestPasswordReset({ body: req.body });
    res.status(202).json({ success: true, data });
  },
  async completePasswordReset(req, res) {
    const config = readSessionCookieConfig();
    const data = await service.completePasswordReset({ body: req.body });
    clearSessionCookie(res, config);
    res.json({ success: true, data });
  },
};
