// Trả danh sách hoặc luồng file in của đơn đã thanh toán; không lưu nội dung riêng tư vào cache.
const service = require("../../services/admin/print-access.service");
module.exports = {
  listOrderPrintFiles: async (req, res) => {
    const result = await service.listOrderPrintFiles({ user: req.user, params: req.params });
    res.set("Cache-Control", "private, no-store").json(result);
  },
  readOrderPrintFile: async (req, res) => {
    const file = await service.readOrderPrintFile({ user: req.user, params: req.params });
    res.set({ "Content-Type": file.mimeType, "Content-Length": String(file.contentLength), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "attachment; filename=memoria-order-print.png" });
    file.body.pipe(res);
  },
  readApprovedPrint: async (req, res) => {
    const file = await service.readApprovedPrint({ user: req.user, params: req.params });
    res.set({ "Content-Type": file.mimeType, "Content-Length": String(file.contentLength), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "attachment; filename=memoria-order-print.png" });
    file.body.pipe(res);
  },
};
