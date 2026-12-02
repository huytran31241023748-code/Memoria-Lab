const { Router } = require("express");
const controller = require("../controllers/shipping.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/quote", requireAuth, controller.quoteShipping);
router.get("/:orderId", requireAuth, controller.getShipment);
module.exports = router;
