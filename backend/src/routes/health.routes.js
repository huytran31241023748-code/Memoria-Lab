const { Router } = require('express');
const controller = require('../controllers/health.controller');
const router = Router();
// Tách kiểm tra tiến trình chạy khỏi kiểm tra kết nối để tình trạng SQL không bị hiểu là tiến trình đã dừng.
router.get('/health', controller.liveness);
router.get('/ready', controller.ready);
module.exports = router;
