const { Router, raw } = require("express");
const controller = require("../controllers/admin.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const { createController } = require("../utils/create-controller");
const vouchers = require("../services/vouchers/management.service");
const reviews = require("../services/reviews/moderation.service");
const contacts = require("../controllers/contact.controller");
const products = require("../controllers/products/management.controller");
const productMedia = require("../controllers/products/media.controller");
const orderState = require('../controllers/orders/state.controller');
const orderQuery = require('../controllers/orders/query.controller');
const cancellation = require('../controllers/orders/cancellation.controller');

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/dashboard", controller.calculateDashboard);
router.get("/products", products.listAdminProducts);
router.post("/products", requireAuthOrigin, products.createProduct);
router.get("/products/summary", products.readSummary);
router.get("/products/:productId/quick-view", products.readAdminProduct);
router.get("/products/:productId", products.readAdminProduct);
router.put("/products/:productId", requireAuthOrigin, products.updateProduct);
router.post("/products/:productId/images", requireAuthOrigin,
  raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: productMedia.MEDIA_LIMIT, inflate: false }),
  productMedia.uploadProductImage);
router.patch("/products/:productId/archive", requireAuthOrigin, products.archiveProduct);
router.patch("/products/:productId/removal", requireAuthOrigin, products.setRemoval);
router.get("/contacts", contacts.listContacts);
router.patch("/contacts/:contactId/status", requireAuthOrigin, contacts.updateContactStatus);
router.get("/orders", controller.listAdminOrders);
router.get('/orders/:orderId', orderQuery.getOrder);
router.patch('/orders/:orderId/status', requireAuthOrigin, orderState.transitionOrder);
router.post('/orders/:orderId/cancel/approve', requireAuthOrigin, cancellation.approveCancel);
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
