const { Router } = require("express");
const controller = require("../controllers/reviews.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const { publicReviewImage, ownReviewImage } = require('../controllers/reviews/image.controller');
const router = Router();
// Trang sản phẩm cho phép đọc đánh giá và ảnh công khai khi chưa đăng nhập.
router.get("/products/:productId", controller.listReviews);
router.get('/images/:fileId', publicReviewImage);
// Các đường dẫn riêng đối chiếu chủ ảnh hoặc chủ đơn với phiên khách hàng.
router.get('/images/:fileId/mine', requireCustomer, ownReviewImage);
router.get("/orders/:orderId/mine", requireCustomer, controller.listOwnOrderReviews);
// Kiểm tra thêm nguồn gửi khi ghi đánh giá mới.
router.post("/products/:productId", requireCustomer, requireAuthOrigin, controller.submitReview);
module.exports = router;
