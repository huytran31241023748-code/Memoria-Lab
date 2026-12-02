const { Router } = require('express');
const controller = require('../controllers/reviews.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.get('/products/:productId', controller.handle);
router.post('/products/:productId', requireAuth, controller.handle);
module.exports = router;
