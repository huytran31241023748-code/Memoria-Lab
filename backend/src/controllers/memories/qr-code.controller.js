const { renderQr } = require("../../services/memories/qr-code.service");
const { getOwnerQrCode } = require("../../services/memories/content.service");

module.exports = {
  async createMemoryQr(req, res) {
    const publicCode = await getOwnerQrCode({ user: req.user, params: req.params });
    res.type("image/svg+xml").send(renderQr(publicCode));
  },
};
