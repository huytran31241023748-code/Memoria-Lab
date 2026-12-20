const service = require("../../services/auth/registration.service");
module.exports = {
  async registerAccount(req, res) {
    // Đưa dữ liệu đăng ký qua bước kiểm tra email và mã xác nhận nếu tính năng này được bật.
    const user = await service.registerAccount({ body: req.body });
    res.set('Cache-Control', 'no-store');
    // Trả 202 để biểu mẫu chuyển sang nhập mã. Chỉ trả 201 khi tài khoản đã được tạo.
    if (!user) return res.status(202).json({ success: true, data: { otp_required: true } });
    res.status(201).json({ success: true, data: { user } });
  },
};
