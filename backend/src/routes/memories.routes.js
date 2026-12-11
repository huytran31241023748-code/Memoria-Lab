const { Router } = require("express");
const controller = require("../controllers/memories.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const router = Router();

router.use((_req, res, next) => { res.set("Cache-Control", "private, no-store"); next(); });
router.get("/shared/:shareCode", controller.getSharedMemory);
router.get("/shared/:shareCode/photos/:fileId", controller.streamSharedPhoto);
router.get("/editor/:orderItemId", requireAuth, controller.getEditorMemory);
router.get("/editor/:orderItemId/qr", requireAuth, controller.createMemoryQr);
router.get("/editor/:orderItemId/photos/:fileId", requireAuth, controller.streamOwnerPhoto);
router.post("/editor/:orderItemId/photos", requireAuthOrigin, requireAuth, controller.receiveMemoryPhoto);
router.post("/editor/:orderItemId/photos/:fileId/complete", requireAuthOrigin, requireAuth, controller.completeMemoryPhoto);
router.post("/", requireAuthOrigin, requireAuth, controller.createMemory);
router.patch("/:memoryId", requireAuthOrigin, requireAuth, controller.updateMemory);
router.post("/:memoryId/disable", requireAuthOrigin, requireAuth, controller.disableMemory);
module.exports = router;
