const { Router } = require("express");
const controller = require("../controllers/memories.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const { requireAuthOrigin } = require("../middlewares/auth-origin.middleware");
const router = Router();

// Nội dung kỷ niệm và ảnh chỉ phản ánh quyền truy cập hiện tại, nên các phản hồi không được lưu vào bộ nhớ đệm.
router.use((_req, res, next) => { res.set("Cache-Control", "private, no-store"); next(); });
router.get("/shared/:shareCode", controller.getSharedMemory);
router.get("/shared/:shareCode/photos/:fileId", controller.streamSharedPhoto);
// Nhánh biên tập dùng phiên khách hàng. Các thao tác ghi bên dưới còn kiểm tra nguồn gửi.
router.get("/editor/:orderItemId", requireCustomer, controller.getEditorMemory);
router.get("/editor/:orderItemId/qr", requireCustomer, controller.createMemoryQr);
router.get("/editor/:orderItemId/photos/:fileId", requireCustomer, controller.streamOwnerPhoto);
router.post("/editor/:orderItemId/photos", requireAuthOrigin, requireCustomer, controller.receiveMemoryPhoto);
router.post("/editor/:orderItemId/photos/:fileId/complete", requireAuthOrigin, requireCustomer, controller.completeMemoryPhoto);
router.post("/", requireAuthOrigin, requireCustomer, controller.createMemory);
router.patch("/:memoryId", requireAuthOrigin, requireCustomer, controller.updateMemory);
router.post("/:memoryId/disable", requireAuthOrigin, requireCustomer, controller.disableMemory);
module.exports = router;
