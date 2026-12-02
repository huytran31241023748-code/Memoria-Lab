const { Router } = require('express');
const controller = require('../controllers/payments.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.post('/vnpay/create', requireAuth, controller.handle);
router.get('/vnpay/return', controller.handle);
router.get('/vnpay/ipn', controller.handle);
router.post('/cod', requireAuth, controller.handle);
module.exports = router;
