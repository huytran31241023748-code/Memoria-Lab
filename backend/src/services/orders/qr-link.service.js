const qr = require("../memories/qr-code.service");

// Cấp liên kết kỷ niệm chỉ cho dòng SP7 trong giao dịch tạo đơn. Các sản phẩm khác không tạo trang.
async function issueForLine(transaction, { line, userId }) {
  if (line.productId !== 7) return null;
  return qr.issueOrderItemQr(transaction, { userId, designId: line.designId, versionId: line.versionId });
}

module.exports = { issueForLine };
