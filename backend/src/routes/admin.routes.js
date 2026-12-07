const { Router } = require("express");
const controller = require("../controllers/admin.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const router = Router();
router.use(requireAuth, requireRole("admin"));
router.get("/dashboard", controller.calculateDashboard);
router.get("/orders", controller.listAdminOrders);
router.post("/orders/:orderId/approve", controller.approveDesign);
router.post(
  "/orders/:orderId/request-revision",
  controller.requestDesignRevision,
);
router.get("/orders/:orderId/print", controller.readApprovedPrint);
module.exports = router;
