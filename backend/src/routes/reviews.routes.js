const { Router } = require("express");
const controller = require("../controllers/reviews.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const router = Router();
router.get("/products/:productId", controller.listReviews);
router.post("/products/:productId", requireAuth, requireRole("customer"), requireAuthOrigin, controller.submitReview);
module.exports = router;
