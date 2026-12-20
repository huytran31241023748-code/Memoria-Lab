const { Router } = require("express");
const controller = require("../controllers/auth.controller");
const { requireAuth, requireCustomer } = require("../middlewares/auth.middleware");
const { requireAuthOrigin, requirePublicAuthOrigin } = require("../middlewares/auth-origin.middleware");
const router = Router();
const social = require('../controllers/auth/social.controller');
// Ngăn lưu đệm phản hồi có thông tin đăng nhập hoặc hồ sơ riêng.
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.post("/register", requirePublicAuthOrigin, controller.registerAccount);
// Đăng nhập nhanh có thể bắt đầu khi chưa có phiên. Liên kết cần phiên khách hàng hiện tại.
router.get('/social', social.status);
router.get('/social/linked', requireCustomer, social.linked);
router.post('/social/google/start', requirePublicAuthOrigin, (req, res, next) =>
  req.body?.mode === 'link' ? requireCustomer(req, res, next) : next(), social.begin);
router.get('/social/google/callback', social.callback);
// Mọi thao tác hủy liên kết và xóa đều yêu cầu đúng nguồn và phiên khách hàng.
router.delete('/social/google', requireAuthOrigin, requireCustomer, controller.unlink);
router.post('/me/deletion-code', requireAuthOrigin, requireCustomer, controller.requestCode);
router.delete('/me', requireAuthOrigin, requireCustomer, controller.remove);
// Tách đăng nhập, đăng xuất và khôi phục mật khẩu theo yêu cầu xác thực của từng bước.
router.post("/login", requirePublicAuthOrigin, controller.login);
router.post("/logout", requireAuthOrigin, requireAuth, controller.logout);
router.post("/password-reset", requirePublicAuthOrigin, controller.requestPasswordReset);
router.post("/password-reset/complete", requirePublicAuthOrigin, controller.completePasswordReset);
router.get("/me", requireAuth, controller.getProfile);
// Chủ phiên có thể đọc, gỡ ảnh hoặc tải ảnh mới qua hai bước.
router.get('/avatar', requireAuth, controller.readAvatar);
router.delete('/avatar', requireAuthOrigin, requireAuth, controller.removeAvatar);
router.post('/avatar/uploads', requireAuthOrigin, requireAuth, controller.startAvatarUpload);
router.post('/avatar/uploads/:fileId/complete', requireAuthOrigin, requireAuth, controller.completeAvatarUpload);
// Chỉ cho phép thay đổi hồ sơ và mật khẩu từ nguồn hợp lệ kèm phiên đăng nhập.
router.patch("/me", requireAuthOrigin, requireAuth, controller.updateProfile);
router.post("/password-change", requireAuthOrigin, requireAuth, controller.changePassword);
// Sổ địa chỉ nhận hàng chỉ dành cho khách hàng.
router.get("/addresses", requireCustomer, controller.listAddresses);
router.post("/addresses", requireAuthOrigin, requireCustomer, controller.createAddress);
router.patch("/addresses/:addressId", requireAuthOrigin, requireCustomer, controller.updateAddress);
router.delete("/addresses/:addressId", requireAuthOrigin, requireCustomer, controller.deleteAddress);
module.exports = router;
