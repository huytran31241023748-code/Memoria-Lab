const service = require("../../services/shipping/ward.service");
// Vũ Huy: HTTP cho danh mục phường/xã. Danh mục công khai, cho phép trình duyệt lưu tạm ngắn.
async function listWards(req, res) {
  const data = await service.listWards({ query: req.query });
  res.set("Cache-Control", "public, max-age=3600");
  res.json({ success: true, data });
}
module.exports = { listWards };
