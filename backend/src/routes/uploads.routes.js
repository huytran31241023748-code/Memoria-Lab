const { Router } = require("express");
const controller = require("../controllers/uploads.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/", requireCustomer, controller.receiveUpload);
router.post("/:fileId/complete", requireCustomer, controller.completeUpload);
router.get("/:fileId", requireCustomer, controller.readPrivateFile);
module.exports = router;
