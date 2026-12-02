const { Router } = require('express');
const controller = require('../controllers/assets.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.get('/', controller.handle);
module.exports = router;
