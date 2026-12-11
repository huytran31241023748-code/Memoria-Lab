const qr = require("../memories/qr-code.service");

async function issueForLine(transaction, { line, userId }) {
  if (line.productId !== 7) return null;
  return qr.issueOrderItemQr(transaction, { userId, designId: line.designId, versionId: line.versionId });
}

module.exports = { issueForLine };
