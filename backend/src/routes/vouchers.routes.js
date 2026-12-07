const { Router } = require("express");
const controller = require("../controllers/vouchers.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/quote", requireAuth, controller.evaluateVoucher);
module.exports = router;
