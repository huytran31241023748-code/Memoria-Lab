const { Router } = require('express');
const controller = require('../controllers/uploads.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.post('/', requireAuth, controller.handle);
router.get('/:fileId', requireAuth, controller.handle);
module.exports = router;
