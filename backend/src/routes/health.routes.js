const { Router } = require('express');
const controller = require('../controllers/health.controller');
const router = Router();
router.get('/health', controller.liveness);
router.get('/ready', controller.ready);
module.exports = router;
