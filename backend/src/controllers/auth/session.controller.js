const service = require("../../services/auth/session.service");
const { readSessionCookieConfig, readSessionCookie, setSessionCookie, clearSessionCookie } = require("../../utils/auth/session-cookie");
module.exports = {
  async login(req, res) {
    const config = readSessionCookieConfig();
    const { user, session } = await service.login({ body: req.body, previousToken: readSessionCookie(req, config) });
    setSessionCookie(res, config, session);
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: { user } });
  },
  async logout(req, res) {
    const data = await service.logout({ user: req.user, auth: req.auth, body: req.body });
    clearSessionCookie(res, readSessionCookieConfig());
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data });
  },
};
