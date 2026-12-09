const service = require("../../services/auth/registration.service");
module.exports = {
  async registerAccount(req, res) {
    const user = await service.registerAccount({ body: req.body });
    res.set('Cache-Control', 'no-store');
    res.status(201).json({ success: true, data: { user } });
  },
};
