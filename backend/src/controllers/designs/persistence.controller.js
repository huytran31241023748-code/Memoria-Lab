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
      res.set("Cache-Control", "private, no-store");
      res.type("png").send(image);
    } catch (error) {
      next(error);
    }
  },
};
