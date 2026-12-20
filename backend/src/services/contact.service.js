const model = require("../models/contact.model");
const validator = require("../validators/contact.validator");
const { AppError } = require("../utils/app-error");

// Chuẩn hóa dữ liệu trước khi lưu. Model chịu trách nhiệm nhận biết mã gửi lặp và chọn mã biên nhận phù hợp.
async function submitContact(command) {
  const contactId = await model.saveContact(validator.submitContact(command));
  return { contact_id: contactId };
}

async function listContacts(command) {
  return model.listContacts(validator.listContacts(command));
}

async function updateContactStatus(command) {
  const saved = await model.setContactStatus(validator.updateContactStatus(command));
  if (!saved) throw new AppError(404, "CONTACT_NOT_FOUND", "Không tìm thấy yêu cầu liên hệ.");
  return saved;
}

module.exports = { submitContact, listContacts, updateContactStatus };
