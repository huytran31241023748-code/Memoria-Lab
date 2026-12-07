const { Router } = require("express");
const controller = require("../controllers/memories.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/", requireAuth, controller.createMemory);
router.get("/shared/:shareCode", controller.getSharedMemory);
router.patch("/:memoryId", requireAuth, controller.updateMemory);
router.post("/:memoryId/disable", requireAuth, controller.disableMemory);
module.exports = router;
