const service = require("../../services/designs/persistence.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createDesign: createController(service.createDesign),
  getDesign: createController(service.getDesign),
  updateDesign: createController(service.updateDesign),
  listDesigns: createController(service.listDesigns),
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
