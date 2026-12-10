const { Router } = require("express");
const controller = require("../controllers/uploads.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/", requireAuth, controller.receiveUpload);
router.post("/:fileId/complete", requireAuth, controller.completeUpload);
router.get("/:fileId", requireAuth, controller.readPrivateFile);
module.exports = router;
