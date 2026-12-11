const { Router } = require("express");
const { requirePublicAuthOrigin } = require("../middlewares/auth-origin.middleware");
const { submitContact } = require("../controllers/contact.controller");

const router = Router();
router.post("/", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); }, requirePublicAuthOrigin, submitContact);

module.exports = router;
