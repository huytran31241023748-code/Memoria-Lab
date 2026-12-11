const service = require("../../services/orders/print-file.service");

async function readOrderItemPrint(req, res) {
  const file = await service.getOrderItemPrint({ user: req.user, params: req.params });
  res.set({
    "Content-Type": file.mimeType,
    "Content-Length": String(file.contentLength),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "attachment; filename=memoria-sp7-print.png",
  });
  file.body.pipe(res);
}

module.exports = { readOrderItemPrint };
