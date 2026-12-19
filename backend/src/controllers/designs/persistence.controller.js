const service = require("../../services/designs/persistence.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Các thao tác thiết kế thông thường dùng bộ chuyển tiếp controller chung.
  createDesign: createController(service.createDesign),
  getDesign: createController(service.getDesign),
  updateDesign: createController(service.updateDesign),
  listDesigns: createController(service.listDesigns),
  // Luồng tải ảnh truyền stream và chuyển lỗi cho middleware xử lý phù hợp.
  async getDesignAsset(req, res, next) {
    try {
      const image = await service.getDesignAsset({
        user: req.user,
        params: req.params,
      });
      res.status(200)
        .set({
          "Cache-Control": "private, no-store",
          "Content-Length": String(image.contentLength),
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": "inline; filename=\"memoria-lab-design.png\"",
        })
        .type(image.mimeType);
      image.body.once("error", (error) => {
        if (res.headersSent) res.destroy(error);
        else next(error);
      });
      image.body.pipe(res);
    } catch (error) {
      next(error);
    }
  },
};
