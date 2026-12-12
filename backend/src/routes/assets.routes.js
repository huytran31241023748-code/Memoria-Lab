const { Router } = require("express");
const controller = require("../controllers/assets/catalog.controller");
const media = require('../controllers/assets/media.controller');
const router = Router();
router.get("/", controller.listAssets);
router.get('/:kind/:id/media',media.media);
router.get('/sticker/:code',controller.resolveSticker);
module.exports = router;
