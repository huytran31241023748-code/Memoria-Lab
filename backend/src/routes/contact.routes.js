const { Router } = require("express");
const { requirePublicAuthOrigin } = require("../middlewares/auth-origin.middleware");
const { submitContact } = require("../controllers/contact.controller");

const router = Router();
// Biểu mẫu công khai vẫn phải gửi từ nguồn hợp lệ. Phản hồi chứa mã yêu cầu nên được trả với no-store.
router.post("/", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); }, requirePublicAuthOrigin, submitContact);

module.exports = router;
