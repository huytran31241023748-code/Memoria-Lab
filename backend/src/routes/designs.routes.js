const { Router } = require("express");
const controller = require("../controllers/designs.controller");
const { getAccountDesigns } = require("../services/designs/account.service");
const { requireCustomer } = require("../middlewares/auth.middleware");
const router = Router();
// Các endpoint yêu cầu khách đăng nhập; route tĩnh được khai báo trước route có tham số.
router.post("/", requireCustomer, controller.createDesign);
router.get("/", requireCustomer, controller.listDesigns);
router.get("/account", requireCustomer, async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json({ success: true, data: await getAccountDesigns({ user: req.user }) });
});
router.get("/:designId/assets/:versionId/:kind", requireCustomer, controller.getDesignAsset);
router.get("/:designId", requireCustomer, controller.getDesign);
router.put("/:designId", requireCustomer, controller.updateDesign);
router.post("/:designId/versions", requireCustomer, controller.saveDesignVersion);
router.post("/:designId/export", requireCustomer, controller.exportDesign);
module.exports = router;
