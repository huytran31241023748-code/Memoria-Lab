const service = require("../../services/auth/password-reset.service");
const { readSessionCookieConfig, clearSessionCookie } = require('../../utils/auth/session-cookie');
const { wakeNotifications } = require('../../services/auth/email-dispatch.service');
module.exports = {
  // Mã 202 cho biết hệ thống đã tiếp nhận yêu cầu, chưa xác nhận thư đã đến hộp thư.
  async requestPasswordReset(req, res) {
    const data = await service.requestPasswordReset({ body: req.body });
    res.status(202).json({ success: true, data });
    wakeNotifications();
  },
  // Dùng mã trong liên kết để đặt lại mật khẩu. Chỉ xóa cookie cũ khi thao tác thành công.
  async completePasswordReset(req, res) {
    const config = readSessionCookieConfig();
    const data = await service.completePasswordReset({ body: req.body });
    clearSessionCookie(res, config);
    res.json({ success: true, data });
    // Đánh thức tiến trình gửi thông báo đổi mật khẩu sau khi trả kết quả cho trình duyệt.
    wakeNotifications();
  },
};
