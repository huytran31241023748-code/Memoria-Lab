const orderItemModel = require("../../models/orders/order-item.model");
// Quyên: điểm nối cấp QR cho dòng SP7 khi tạo đơn thành công (QUY TẮC THIẾT KẾ mục 1 và 13.1).
// Việc cấp mã/link QR là của Huy (module memories). Khi Huy bàn giao, hàm cần có dạng:
//   issueOrderItemQr(transaction, { orderId, orderItemId, userId, designId, versionId })
// trong backend/src/services/memories/qr-code.service.js, chạy trong transaction tạo đơn đang mở.
// Chưa có hàm đó thì không làm gì (đơn vẫn tạo được); không tự tạo mã QR thay Huy.

const QR_PRODUCT_ID = 7;

function loadQrService() {
  try {
    return require("../memories/qr-code.service");
  } catch {
    return {};
  }
}

async function issueForOrder(transaction, { orderId, userId }) {
  const qrCode = loadQrService();
  if (typeof qrCode.issueOrderItemQr !== "function") return { issued: 0, pending: true };
  const items = await orderItemModel.findItemsOfOrder({ orderId }, transaction);
  let issued = 0;
  for (const item of items.filter((row) => row.product_id === QR_PRODUCT_ID)) {
    await qrCode.issueOrderItemQr(transaction, {
      orderId, orderItemId: item.order_item_id, userId, designId: item.design_id, versionId: item.version_id,
    });
    issued += 1;
  }
  return { issued, pending: false };
}

module.exports = { issueForOrder };
