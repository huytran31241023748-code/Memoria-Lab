const { Router } = require("express");
const controller = require("../controllers/reviews.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const router = Router();
router.get("/products/:productId", controller.listReviews);
router.post("/products/:productId", requireAuth, controller.submitReview);
module.exports = router;
