const { Router } = require("express");
const controller = require("../controllers/orders.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.get("/", requireAuth, controller.listOrders);
router.post("/", requireAuth, controller.createOrder);
// Xem trước tổng tiền + mã giảm giá trước khi đặt (cùng công thức với lúc tạo đơn).
router.post("/quote", requireAuth, controller.calculateOrderTotal);
router.get("/:orderId/items/:orderItemId/print", requireAuth, controller.readOrderItemPrint);
router.get("/:orderId", requireAuth, controller.getOrder);
router.post("/:orderId/cancel", requireAuth, controller.cancelOrder);
router.post("/:orderId/revisions", requireAuth, controller.submitOrderRevision);
module.exports = router;
