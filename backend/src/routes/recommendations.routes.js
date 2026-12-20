// Vũ Huy: đề xuất sản phẩm cá nhân hóa trên trang chủ.
const { Router } = require('express');
const { optionalAuth } = require('../middlewares/optional-auth.middleware');
const { requirePublicAuthOrigin } = require('../middlewares/auth-origin.middleware');
const controller = require('../controllers/recommendations.controller');

const router = Router();
// Danh tính lấy từ phiên (customer) hoặc cookie khách do server cấp; không nhận user_id từ frontend.
router.get('/', optionalAuth, controller.getRecommendations);
// Ghi sự kiện cần Origin đúng website (chặn trang khác gửi thay khách), kể cả khi chưa đăng nhập.
router.post('/events', requirePublicAuthOrigin, optionalAuth, controller.recordRecommendationEvent);
module.exports = router;
