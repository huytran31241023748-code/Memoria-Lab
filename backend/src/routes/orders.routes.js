const { Router } = require("express");
const controller = require("../controllers/orders.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const { requireAuthOrigin } = require('../middlewares/auth-origin.middleware');
const router = Router();

router.get("/", requireCustomer, controller.listOrders);
router.post("/", requireCustomer, controller.createOrder);

// Xem trước tổng tiền + mã giảm giá trước khi đặt (cùng công thức với lúc tạo đơn).
router.post("/quote", requireCustomer, controller.calculateOrderTotal);

// Khách hàng tải file in SP7 theo dòng đơn hàng.
router.get("/:orderId/items/:orderItemId/print", requireCustomer, controller.readOrderItemPrint);
router.get("/:orderId", requireCustomer, controller.getOrder);
router.post("/:orderId/cancel", requireCustomer, requireAuthOrigin, controller.cancelOrder);
router.post('/:orderId/cancel-unpaid', requireCustomer, requireAuthOrigin, controller.cancelUnpaid);
router.post("/:orderId/revisions", requireCustomer, controller.submitOrderRevision);

module.exports = router;
