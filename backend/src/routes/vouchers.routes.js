// Route voucher dành cho khách đã đăng nhập; danh tính lấy từ phiên, không nhận từ dữ liệu tự khai.
const { Router } = require("express");
const controller = require("../controllers/vouchers.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const router = Router();
router.post("/quote", requireCustomer, controller.evaluateVoucher);
module.exports = router;
