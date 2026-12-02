const { Router } = require('express');
const controller = require('../controllers/shipping.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.post('/quote', requireAuth, controller.handle);
router.get('/:orderId', requireAuth, controller.handle);
module.exports = router;
