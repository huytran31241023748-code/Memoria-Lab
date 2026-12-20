const service = require("../services/contact.service");
const { AppError } = require("../utils/app-error");
const { createController } = require("../utils/create-controller");

// Trả mã yêu cầu do tầng nghiệp vụ cấp để trang Liên hệ hiển thị biên nhận.
async function submitContact(req, res) {
  if (!req.is("application/json")) throw new AppError(415, "CONTACT_CONTENT_TYPE", "Yêu cầu phải được gửi từ biểu mẫu Liên hệ.");
  const data = await service.submitContact({ body: req.body });
  res.status(201).json({ success: true, data });
}

module.exports = {
  submitContact,
  listContacts: createController(service.listContacts),
  updateContactStatus: createController(service.updateContactStatus),
};
