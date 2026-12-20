const { renderQr } = require("../../services/memories/qr-code.service");
const { getOwnerQrCode } = require("../../services/memories/content.service");

// Xuất ảnh QR cho chủ đơn dưới dạng SVG, lấy đích chia sẻ từ trang kỷ niệm đã gắn với dòng đơn.
module.exports = {
  async createMemoryQr(req, res) {
    const publicCode = await getOwnerQrCode({ user: req.user, params: req.params });
    res.type("image/svg+xml").send(renderQr(publicCode));
  },
};
