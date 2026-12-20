const service = require("../../services/auth/profile.service");
const { createController } = require("../../utils/create-controller");
const { readSessionCookieConfig, clearSessionCookie } = require('../../utils/auth/session-cookie');
module.exports = {
  // Lấy hồ sơ từ phiên đã xác thực và ngăn trình duyệt lưu đệm dữ liệu cá nhân.
  async getProfile(req, res) {
    const data = await service.getProfile({ user: req.user, auth: req.auth });
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data });
  },
  // Chuyển thông tin chỉnh sửa cho lớp nghiệp vụ kiểm tra các trường được phép.
  updateProfile: createController(service.updateProfile),
  // Xóa cookie sau khi máy chủ đã đổi mật khẩu và thu hồi phiên.
  async changePassword(req, res) {
    const config = readSessionCookieConfig();
    const data = await service.changePassword({ user: req.user, auth: req.auth, body: req.body });
    clearSessionCookie(res, config);
    res.json({ success: true, data });
  },
};
