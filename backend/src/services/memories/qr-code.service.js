const { randomBytes } = require("node:crypto");
const qrcode = require("qrcode-generator");
const { AppError } = require("../../utils/app-error");
const { readSessionCookieConfig } = require("../../utils/auth/session-cookie");
const memoryModel = require("../../models/memories/memory.model");

// Checkout gọi đúng một lần cho mỗi dòng SP7 ngay trước khi ghi dòng trong cùng transaction.
async function issueOrderItemQr(transaction, { userId, designId, versionId }) {
  if (!transaction) throw new TypeError("Cấp QR phải chạy trong transaction tạo đơn.");
  const publicCode = randomBytes(24).toString("base64url");
  const memoryId = await memoryModel.insertMemory({ userId, designId, versionId, publicCode }, transaction);
  if (!memoryId) throw new AppError(409, "MEMORY_DESIGN_INVALID", "Thiết kế SP7 của dòng đơn không hợp lệ.");
  return memoryId;
}

function buildShareUrl(publicCode) {
  const url = new URL("/memory.html", readSessionCookieConfig().origin);
  url.searchParams.set("code", publicCode);
  return url.href;
}

function renderQr(publicCode) {
  const qr = qrcode(0, "M");
  qr.addData(buildShareUrl(publicCode));
  qr.make();
  return qr.createSvgTag(6, 24);
}

module.exports = { issueOrderItemQr, buildShareUrl, renderQr };
