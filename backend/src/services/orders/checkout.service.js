const crypto = require("node:crypto");
const { AppError } = require("../../utils/app-error");
const atomic = require("../../models/orders/atomic.model");
const accounts = require("../../models/auth/account.model");
const orderModel = require("../../models/orders/order.model");
const orderItemModel = require("../../models/orders/order-item.model");
const historyModel = require("../../models/orders/state-history.model");
const cartItemModel = require("../../models/cart/cart-item.model");
const validator = require("../../validators/orders/checkout.validator");
const pricing = require("./pricing.service");
const confirmation = require("./confirmation-email.service");
const query = require("./query.service");
const voucherUsage = require("../vouchers/usage.service");
const shippingTracking = require("../shipping/tracking.service");
const { resolveWard } = require("../shipping/ward.service");
const qr = require("./qr-link.service");
// Quyên: điều phối tạo đơn bằng MỘT transaction (docs/api/README.md, mục "Quy định giao dịch khi tạo đơn").
// Chỉ service này mở/commit/rollback. Hàm của Cường, Vũ Huy nhận transaction đang mở, không tự commit.
// Bất kỳ bước nào lỗi → rollback toàn bộ: không còn đơn dở, không giữ lượt voucher, không có
// shipments/cod_collections, giỏ còn nguyên.

const PAYMENT_DUE_HOURS = 24; // VNPay: đơn chờ thanh toán 24 giờ (QUY ƯỚC CHUNG).

// Mã đơn cho khách: ML + ngày đặt theo giờ Việt Nam + '-' + order_id đủ 6 chữ số, ví dụ ML20261209-000123.
// order_id do SQL Server cấp nên không trùng khi nhiều đơn cùng lúc (đề xuất mục 7, chờ Huy xác nhận).
function buildOrderCode(orderId, createdAt) {
  const date = new Date(createdAt).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).replaceAll("-", "");
  return `ML${date}-${String(orderId).padStart(6, "0")}`;
}

async function createOrder(command) {
  const input = validator.createOrder(command);

  const order = await atomic.runAtomic(command?.transaction, async (transaction) => {
    // Khóa hồ sơ trước giỏ để khách không thể tạo đơn đồng thời với xóa tài khoản.
    await accounts.lockActiveCustomer(input.userId, transaction);
    const ward = input.wardCode ? await resolveWard(input, transaction) : null;
    // Bước 1–5: khóa và kiểm tra lại giỏ, tính tiền hàng, giảm voucher, phí giao (cùng công thức với xem trước).
    const prepared = await pricing.prepareOrder(transaction, {
      userId: input.userId,
      provinceCode: input.provinceCode,
      voucherCode: input.voucherCode,
      cartItemIds: input.cartItemIds,
      lock: true,
    });

    // Bước 6: tổng khách đã thấy khác tổng máy chủ → dừng, khách xác nhận lại số mới.
    if (prepared.grandTotal !== input.expectedTotal) {
      const error = new AppError(409, "PRICE_CHANGED",
        `Tổng tiền đã thay đổi thành ${prepared.grandTotal.toLocaleString("vi-VN")}đ. Vui lòng xem lại và xác nhận.`);
      // Bảng tiền mới được trả về giao diện qua error middleware (chỉ các trường công khai).
      const totals = pricing.totalsView(prepared);
      error.publicDetails = {
        subtotal: totals.subtotal,
        voucher_code: totals.voucher_code,
        discount_total: totals.discount_total,
        free_shipping_applied: totals.free_shipping_applied,
        shipping_fee: totals.shipping_fee,
        grand_total: totals.grand_total,
        currency: totals.currency,
      };
      throw error;
    }

    // Bước 7: ghi đơn (bản chụp địa chỉ, giá, voucher, phí) rồi gán mã đơn chính thức.
    // Đơn VNPay: chờ thanh toán 24 giờ. Nhóm đã bỏ bước duyệt thiết kế (QUY TẮC THIẾT KẾ 10/12).
    const orderStatus = "awaiting_payment";
    const saved = await orderModel.insertOrder({
      temporaryCode: `TMP-${crypto.randomUUID()}`,
      userId: input.userId,
      orderStatus,
      paymentMethod: input.paymentMethod,
      paymentDueAt: new Date(Date.now() + PAYMENT_DUE_HOURS * 3600 * 1000),
      recipientName: input.recipientName,
      recipientPhone: input.recipientPhone,
      provinceCode: input.provinceCode,
      province: prepared.province.province_name,
      district: input.district,
      wardCode: ward?.ward_code ?? null,
      ward: ward?.ward_name ?? input.ward,
      addressDetail: input.addressDetail,
      deliveryNote: input.deliveryNote,
      customerNote: input.customerNote,
      subtotal: prepared.subtotal,
      voucherId: prepared.voucher?.voucherId ?? null,
      voucherCode: prepared.voucher?.voucherCode ?? null,
      voucherType: prepared.voucher?.type ?? null,
      voucherValue: prepared.voucher?.value ?? null,
      discountTotal: prepared.discountTotal,
      shippingZone: prepared.shipping.shippingZone,
      rateVersion: prepared.shipping.rateVersion,
      shippingFee: prepared.shipping.shippingFee,
      grandTotal: prepared.grandTotal,
    }, transaction);
    const orderId = saved.order_id;
    const orderCode = buildOrderCode(orderId, saved.created_at);
    await orderModel.setOrderCode({ orderId, orderCode }, transaction);

    // Bước 8: dòng đơn khóa đúng cặp thiết kế/phiên bản; combo ghi 2 thành phần.
    const designStatus = null; // đã bỏ duyệt thiết kế: cột design_status giữ NULL, không dùng nữa
    for (const line of prepared.lines) {
      const memoryId = await qr.issueForLine(transaction, { line, userId: input.userId });
      const item = await orderItemModel.insertOrderItem({
        orderId,
        productId: line.productId,
        productNameSnapshot: line.productName,
        specSnapshot: line.specsJson,
        optionsSnapshot: JSON.stringify(line.options),
        unitPrice: line.unitPrice,
        additionalCopyUnitPrice: line.additionalCopyUnitPrice,
        surchargePerUnit: line.surchargePerUnit,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
        designId: line.designId,
        versionId: line.versionId,
        comboGroupId: line.comboGroupId,
        memoryId,
        personalNote: line.personalNote,
        designStatus: line.components.length ? null : designStatus,
      }, transaction);
      for (const component of line.components) {
        await orderItemModel.insertOrderItemComponent({ orderItemId: item.order_item_id, ...component, designStatus }, transaction);
      }
    }

    // Bước 9: lượt voucher (Cường). Đơn VNPay giữ chỗ (reserved).
    if (prepared.voucher) {
      await voucherUsage.reserveVoucherUsage(transaction, {
        voucherId: prepared.voucher.voucherId,
        userId: input.userId,
        orderId,
        paymentMethod: input.paymentMethod,
      });
    }

    // Bước 10: vận chuyển (Vũ Huy). Nhóm đã bỏ COD nên không tạo thu COD.
    await shippingTracking.createShipment(transaction, { orderId, actorUserId: input.userId });

    // Bước 11: lịch sử trạng thái đầu tiên.
    await historyModel.insertOrderStateEvent({
      orderId, fromStatus: null, toStatus: orderStatus, actorType: "customer", actorUserId: input.userId, reason: "Tạo đơn",
    }, transaction);

    // Bước 12: chỉ xóa các dòng giỏ vừa đặt; dòng không chọn vẫn ở giỏ. Ghi thư xác nhận chờ gửi.
    await cartItemModel.deleteCartLines({ userId: input.userId, cartItemIds: prepared.lines.map((line) => line.cartItemId) }, transaction);
    await confirmation.queueOrderConfirmation({ userId: input.userId, orderId, orderCode }, transaction);

    return query.buildOrderView(orderId, transaction);
  });

  // Sau commit: gọi gửi thư xác nhận. Gửi lỗi không ảnh hưởng đơn đã tạo.
  // Khi chạy trong transaction kiểm thử thì không gửi (đơn chưa thật sự lưu).
  const email = command?.transaction ? { queued: true, sent: false } : await confirmation.sendOrderConfirmation(order);
  return { ...order, confirmation_email: email };
}

module.exports = { createOrder, buildOrderCode };
