// Các route quản trị dùng chung kiểm tra phiên và vai trò; thao tác ghi được gắn thêm kiểm tra Origin.
const { Router, raw } = require("express");
const controller = require("../controllers/admin.controller");
const { getOrder } = require("../controllers/orders/query.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const { createController } = require("../utils/create-controller");
const vouchers = require("../services/vouchers/management.service");
const reviews = require("../services/reviews/moderation.service");
const contacts = require("../controllers/contact.controller");
const products = require("../controllers/products/management.controller");
const productMedia = require("../controllers/products/media.controller");
const assetManagement = require("../controllers/assets/management.controller");
const assetMedia = require("../controllers/assets/media.controller");
const productionWorkspace = require('../controllers/admin/production-workspace.controller');
const managedUsers = require("../controllers/auth/users-management.controller");
const { adminReviewImage } = require("../controllers/reviews/image.controller");

const categories = require("../services/products/categories.service");
const promotions = require("../services/products/promotions.service");
const orderState = require("../controllers/orders/state.controller");
const cancellation = require("../controllers/orders/cancellation.controller");
const router = Router();

// Áp dụng quyền Admin cho toàn router; duyệt yêu cầu hủy đơn không phải duyệt thiết kế đã bỏ.
router.use(requireAuth, requireRole("admin"));

router.get("/dashboard", controller.calculateDashboard);
router.get("/promotions", createController(promotions.list));
router.get("/promotions/products", createController(promotions.products));
router.get("/promotions/:id", createController(promotions.detail));
router.post("/promotions", requireAuthOrigin, createController(promotions.create));
router.put("/promotions/:id", requireAuthOrigin, createController(promotions.update));
router.patch("/promotions/:id/status", requireAuthOrigin, createController(promotions.status));
router.get('/assets',assetManagement.listAssets);
router.get('/assets/:kind/:id',assetManagement.getAsset);
router.post('/assets',requireAuthOrigin,assetManagement.saveAsset);
router.put('/assets/:kind/:id',requireAuthOrigin,assetManagement.saveAsset);
router.patch('/assets/:kind/:id/status',requireAuthOrigin,assetManagement.setStatus);
// Đọc upload dưới dạng nhị phân với giới hạn dung lượng; controller còn kiểm tra nội dung file thực.
router.post('/assets/upload',requireAuthOrigin,
  raw({type:['image/jpeg','image/png','image/webp','font/ttf','font/otf'],limit:assetMedia.maxBytes,inflate:false}),assetMedia.upload);
router.get('/assets/:kind/:id/media',(req,res,next)=>{req.isAdminAssetMedia=true;next();},assetMedia.media);
router.get("/users", managedUsers.listManagedUsers);
router.patch("/users/:userId/status", requireAuthOrigin, managedUsers.updateManagedUser);
router.get("/products", products.listAdminProducts);
router.get("/product-categories", createController(categories.list));
router.post("/product-categories", requireAuthOrigin, createController(categories.create));
router.get("/product-categories/:code", createController(categories.detail));
router.patch("/product-categories/:code", requireAuthOrigin, createController(categories.rename));
router.patch("/product-categories/:code/status", requireAuthOrigin, createController(categories.changeStatus));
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
router.get("/orders/:orderId", getOrder);
router.patch("/orders/:orderId/status", requireAuthOrigin, orderState.transitionOrder);
router.post("/orders/:orderId/cancel/approve", requireAuthOrigin, cancellation.approveCancel);
router.post("/orders/:orderId/cancel/reject", requireAuthOrigin, cancellation.rejectCancel);
router.get('/print-jobs', productionWorkspace.listPrintJobs);
router.get('/orders/:orderId/print/detail', productionWorkspace.readPrintDetail);
router.get('/orders/:orderId/print/preview', productionWorkspace.readPrintPreview);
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
router.get("/reviews/images/:fileId", adminReviewImage);
router.put("/reviews/:reviewId/reply", requireAuthOrigin, createController(reviews.replyToReview));
router.patch("/reviews/:reviewId/status", requireAuthOrigin, createController(reviews.moderateReview));

module.exports = router;
