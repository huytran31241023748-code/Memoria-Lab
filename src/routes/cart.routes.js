const { Router } = require("express");
const controller = require("../controllers/cart.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.get("/", requireAuth, controller.getCart);
router.post("/items", requireAuth, controller.addCartItem);
router.patch("/items/:itemId", requireAuth, controller.updateCartItem);
router.delete("/items/:itemId", requireAuth, controller.removeCartItem);
// Sau khi đăng nhập: chuyển giỏ trên trình duyệt (memoria_cart) vào giỏ tài khoản (QUY TẮC 8.3).
router.post("/merge", requireAuth, controller.mergeGuestCart);
// Xem trước mã giảm giá cho các dòng đang chọn trong giỏ (QUY TẮC 8.5).
router.post("/voucher-preview", requireAuth, controller.previewCartVoucher);
module.exports = router;
