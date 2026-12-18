const service = require("../../services/auth/registration.service");
module.exports = {
  async registerAccount(req, res) {
    const user = await service.registerAccount({ body: req.body });
    res.set('Cache-Control', 'no-store');
    if (!user) return res.status(202).json({ success: true, data: { otp_required: true } });
    res.status(201).json({ success: true, data: { user } });
  },
};
