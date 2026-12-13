const { Router } = require("express");
const controller = require("../controllers/shipping.controller");
const { requireAuth, requireCustomer } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const router = Router();
router.post("/quote", requireCustomer, controller.quoteShipping);
// Vũ Huy: màn Admin Vận chuyển. Đặt trước /:orderId để "admin" không bị hiểu là mã đơn.
router.get("/admin", requireAuth, requireRole("admin"), controller.listAdminShipments);
router.patch("/admin/:orderId", requireAuthOrigin, requireAuth, requireRole("admin"), controller.updateShipmentByAdmin);
// Vũ Huy: danh mục phường/xã theo tỉnh cho ô chọn địa chỉ (công khai, chỉ đọc). Đặt trước /:orderId.
router.get("/wards", controller.listWards);
router.get("/:orderId", requireAuth, controller.getShipment);
module.exports = router;
