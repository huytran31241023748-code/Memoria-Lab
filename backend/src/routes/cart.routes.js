const { Router } = require("express");
const controller = require("../controllers/cart.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const router = Router();
router.get("/", requireCustomer, controller.getCart);
router.post("/items", requireCustomer, controller.addCartItem);
router.patch("/items/:itemId", requireCustomer, controller.updateCartItem);
router.delete("/items/:itemId", requireCustomer, controller.removeCartItem);
// Sau khi đăng nhập: chuyển giỏ trên trình duyệt (memoria_cart) vào giỏ tài khoản (QUY TẮC 8.3).
router.post("/merge", requireCustomer, controller.mergeGuestCart);
// Xem trước mã giảm giá cho các dòng đang chọn trong giỏ (QUY TẮC 8.5).
router.post("/voucher-preview", requireCustomer, controller.previewCartVoucher);
module.exports = router;
