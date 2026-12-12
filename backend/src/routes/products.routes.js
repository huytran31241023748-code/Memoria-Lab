const { Router } = require("express");
const controller = require("../controllers/products.controller");
const { readProductImage } = require("../controllers/products/media.controller");
const router = Router();
router.get("/", controller.listProducts);
router.get("/media/:file", readProductImage);
router.get("/:productId", controller.getProduct);
module.exports = router;
