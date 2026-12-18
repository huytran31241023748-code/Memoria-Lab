// Định tuyến API sản phẩm công khai: danh sách, danh mục, ảnh và chi tiết; route tĩnh đặt trước route tham số.
const { Router } = require("express");
const controller = require("../controllers/products.controller");
const { readProductImage } = require("../controllers/products/media.controller");
const { createController } = require("../utils/create-controller");
const { listPublic } = require("../services/products/categories.service");
const router = Router();
router.get("/", controller.listProducts);
router.get("/categories", createController(listPublic));
router.get("/media/:file", readProductImage);
router.get("/:productId", controller.getProduct);
module.exports = router;
