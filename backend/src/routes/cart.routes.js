const { Router } = require('express');
const controller = require('../controllers/cart.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.get('/', requireAuth, controller.handle);
router.post('/items', requireAuth, controller.handle);
router.patch('/items/:itemId', requireAuth, controller.handle);
router.delete('/items/:itemId', requireAuth, controller.handle);
module.exports = router;
