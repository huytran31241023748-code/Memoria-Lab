const { Router } = require("express");
const controller = require("../controllers/payments.controller");
const { requireAuth, requireCustomer } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const router = Router();
router.post("/vnpay/create", requireCustomer, controller.createVnpayPayment);
router.get("/vnpay/return", controller.readVnpayReturn);
router.get("/vnpay/ipn", controller.processVnpayIpn);
router.post("/cod", requireCustomer, controller.registerCod);
// Vũ Huy: màn Admin Thanh toán — chỉ đọc, không có thao tác đặt "đã thanh toán".
router.get("/admin", requireAuth, requireRole("admin"), controller.listAdminPayments);
router.get("/admin/:orderId", requireAuth, requireRole("admin"), controller.getAdminPaymentDetail);
module.exports = router;
