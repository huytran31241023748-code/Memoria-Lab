const service = require("../../services/auth/session.service");
const { readSessionCookieConfig, readSessionCookie, setSessionCookie, clearSessionCookie } = require("../../utils/auth/session-cookie");
module.exports = {
  // Truyền cả mã phiên cũ để thu hồi khi cấp phiên đăng nhập mới.
  async login(req, res) {
    const config = readSessionCookieConfig();
    const { user, session } = await service.login({ body: req.body, previousToken: readSessionCookie(req, config) });
    // Đặt mã phiên trong cookie và chỉ gửi thông tin người dùng trong nội dung phản hồi.
    setSessionCookie(res, config, session);
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: { user } });
  },
  // Thu hồi phiên trên máy chủ trước khi xóa cookie của trình duyệt.
  async logout(req, res) {
    const data = await service.logout({ user: req.user, auth: req.auth, body: req.body });
    clearSessionCookie(res, readSessionCookieConfig());
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data });
  },
};
