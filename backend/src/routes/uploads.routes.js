const { Router } = require("express");
const controller = require("../controllers/uploads.controller");
const { requireCustomer } = require("../middlewares/auth.middleware");
const router = Router();
// Tiếp nhận yêu cầu tải tệp lên.
router.post("/", requireCustomer, controller.receiveUpload);
// Hoàn tất quá trình tải tệp và xác minh nội dung.
router.post("/:fileId/complete", requireCustomer, controller.completeUpload);
// Đọc tệp riêng tư theo quyền sở hữu của khách hàng.
router.get("/:fileId", requireCustomer, controller.readPrivateFile);

module.exports = router;
