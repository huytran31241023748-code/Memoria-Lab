const { Router } = require("express");
const controller = require("../controllers/admin.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const { createController } = require("../utils/create-controller");
const vouchers = require("../services/vouchers/management.service");
const reviews = require("../services/reviews/moderation.service");
const contacts = require("../controllers/contact.controller");

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/dashboard", controller.calculateDashboard);
router.get("/contacts", contacts.listContacts);
router.patch("/contacts/:contactId/status", requireAuthOrigin, contacts.updateContactStatus);
router.get("/orders", controller.listAdminOrders);
router.post("/orders/:orderId/approve", controller.approveDesign);
router.post("/orders/:orderId/request-revision", controller.requestDesignRevision);
router.get("/orders/:orderId/print", controller.readApprovedPrint);
router.get("/orders/:orderId/print-files", controller.listOrderPrintFiles);
router.get("/orders/:orderId/print-files/:fileId", controller.readOrderPrintFile);

router.get("/vouchers", createController(vouchers.listVouchers));
router.post("/vouchers", requireAuthOrigin, createController(vouchers.createVoucher));
router.put("/vouchers/:voucherId", requireAuthOrigin, createController(vouchers.updateVoucher));
router.patch("/vouchers/:voucherId/pause", requireAuthOrigin, createController(vouchers.pauseVoucher));
router.delete("/vouchers/:voucherId", requireAuthOrigin, createController(vouchers.deleteVoucher));

module.exports = router;
router.get("/reviews", createController(reviews.listAdminReviews));
router.patch("/reviews/:reviewId/status", requireAuthOrigin, createController(reviews.moderateReview));

module.exports = router;
