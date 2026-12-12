
const { Router } = require("express");
const controller = require("../controllers/orders.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");

const router = Router();

router.get("/", requireCustomer, controller.listOrders);
router.post("/", requireCustomer, controller.createOrder);

// Xem trước tổng tiền + mã giảm giá trước khi đặt.
router.post("/quote", requireCustomer, controller.calculateOrderTotal);

// Khách hàng tải file in SP7 theo dòng đơn hàng.
router.get(
  "/:orderId/items/:orderItemId/print",
  requireCustomer,
  controller.readOrderItemPrint
);

// Các chức năng đơn hàng hiện có.
router.get("/:orderId", requireCustomer, controller.getOrder);
router.post("/:orderId/cancel", requireCustomer, controller.cancelOrder);
router.post("/:orderId/revisions", requireCustomer, controller.submitOrderRevision);

module.exports = router;