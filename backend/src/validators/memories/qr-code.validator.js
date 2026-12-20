// Mã QR của chủ đơn dùng cùng cách đọc phiên và mã dòng đơn với màn quản lý kỷ niệm.
const { getEditorMemory } = require("./content.validator");

module.exports = { createMemoryQr: getEditorMemory };
