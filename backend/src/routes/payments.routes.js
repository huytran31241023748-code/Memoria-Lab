const { Router } = require("express");
const controller = require("../controllers/payments.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/vnpay/create", requireAuth, controller.createVnpayPayment);
router.get("/vnpay/return", controller.readVnpayReturn);
router.get("/vnpay/ipn", controller.processVnpayIpn);
router.post("/cod", requireAuth, controller.registerCod);
module.exports = router;
