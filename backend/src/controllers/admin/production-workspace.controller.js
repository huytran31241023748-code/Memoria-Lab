// Nối danh sách, chi tiết công việc và luồng ảnh xem trước của đúng dòng đơn được chọn.
const service = require("../../services/admin/production-workspace.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listPrintJobs: createController(service.listPrintJobs),
  readPrintDetail: createController(service.readPrintDetail),
  readPrintPreview: stream('readPreview', 'inline'),
};

// Đóng stream khi client ngắt kết nối; lỗi sau khi gửi header phải hủy response thay vì gửi JSON lỗi.
function stream(operation, disposition) {
  return async (req, res, next) => {
    try {
      const file = await service[operation]({ user: req.user, params: req.params, query: req.query });
      res.status(200).set({ 'Content-Type': file.mimeType, 'Content-Length': String(file.contentLength),
        'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': `${disposition}; filename="${file.filename}"` });
      file.body.once('error', error => res.headersSent ? res.destroy(error) : next(error));
      res.once('close', () => file.body.destroy?.());
      file.body.pipe(res);
    } catch (error) { next(error); }
  };
}
