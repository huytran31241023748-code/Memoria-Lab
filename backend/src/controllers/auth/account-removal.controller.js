const service = require('../../services/auth/account-removal.service');
const { clearSessionCookie, readSessionCookieConfig } = require('../../utils/auth/session-cookie');

// Chỉ xóa cookie khi giao dịch đóng tài khoản đã thành công.
function handle(operation, clear = false) {
  return async (req, res) => {
    const config = clear && readSessionCookieConfig();
    const data = await operation({ auth: req.auth, user: req.user, body: req.body });
    if (clear) clearSessionCookie(res, config);
    res.json({ success: true, data });
  };
}

// Chỉ thao tác xóa hồ sơ kết thúc phiên. Gỡ Google và gửi mã vẫn giữ khách đăng nhập.
module.exports = {
  unlink: handle(service.unlink),
  requestCode: handle(service.requestCode),
  remove: handle(service.remove, true),
};
