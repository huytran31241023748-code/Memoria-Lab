const { Router } = require("express");
const controller = require("../controllers/cart.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.get("/", requireAuth, controller.getCart);
router.post("/items", requireAuth, controller.addCartItem);
router.patch("/items/:itemId", requireAuth, controller.updateCartItem);
router.delete("/items/:itemId", requireAuth, controller.removeCartItem);
module.exports = router;
