const { Router } = require("express");
const controller = require("../controllers/products.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.get("/", controller.listProducts);
router.get("/:productId", controller.getProduct);
module.exports = router;
