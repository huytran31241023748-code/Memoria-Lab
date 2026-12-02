const { Router } = require('express');
const controller = require('../controllers/memories.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = Router();
router.post('/', requireAuth, controller.handle);
router.get('/shared/:shareCode', controller.handle);
router.patch('/:memoryId', requireAuth, controller.handle);
router.post('/:memoryId/disable', requireAuth, controller.handle);
module.exports = router;
