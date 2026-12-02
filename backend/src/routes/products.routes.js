const { Router } = require('express');
const controller = require('../controllers/products.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.get('/', controller.handle);
router.get('/:productId', controller.handle);
module.exports = router;
