const { Router } = require("express");
const controller = require("../controllers/auth.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireAuthOrigin, requirePublicAuthOrigin } = require("../middlewares/auth-origin.middleware");
const router = Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.post("/register", requirePublicAuthOrigin, controller.registerAccount);
router.post("/login", requirePublicAuthOrigin, controller.login);
router.post("/logout", requireAuthOrigin, requireAuth, controller.logout);
router.post("/password-reset", controller.requestPasswordReset); // Khung trên main; task 08:30, trả 501.
router.get("/me", requireAuth, controller.getProfile);
router.patch("/me", requireAuth, controller.updateProfile);
router.get("/addresses", requireAuth, controller.listAddresses);
router.post("/addresses", requireAuth, controller.createAddress);
module.exports = router;
