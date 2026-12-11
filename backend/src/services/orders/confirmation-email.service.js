const orderModel = require("../../models/orders/order.model");
const emailService = require("../email.service");
const { emailConfig } = require("../../config/email");
// Quyên: dữ liệu thư xác nhận đơn và vị trí gọi gửi sau khi đơn đã lưu thành công.
// - Trong transaction tạo đơn: queueOrderConfirmation ghi email_outbox (pending) cùng lúc với đơn.
// - Sau commit: sendOrderConfirmation dựng nội dung và gọi dịch vụ email dùng chung của Yến.
//   Gửi lỗi (hoặc dịch vụ email chưa triển khai) KHÔNG hủy đơn; thư giữ trạng thái pending để gửi lại
//   bằng cùng event_key. Gửi hoàn chỉnh và gửi lại thuộc giai đoạn 3.

function confirmationEventKey(orderCode) {
  return `order:${orderCode}:confirmation`;
}

async function queueOrderConfirmation({ userId, orderId, orderCode }, transaction) {
  const eventKey = confirmationEventKey(orderCode);
  await orderModel.insertConfirmationOutbox({ userId, orderId, eventKey }, transaction);
  return eventKey;
}

const VND = (value) => `${Number(value).toLocaleString("vi-VN")}đ`;

// Nội dung thư dựng từ đơn đã lưu (không từ dữ liệu trình duyệt gửi lên).
function buildConfirmationMessage(order, recipient) {
  const lines = order.items.map((item) =>
    `- ${item.product_name} × ${item.quantity}: ${VND(item.line_total)}`);
  const text = [
    `Chào ${recipient.display_name},`,
    `Memoria Lab đã nhận đơn ${order.order_code}.`,
    ...lines,
    `Tiền hàng: ${VND(order.subtotal)}`,
    `Giảm giá: ${VND(order.discount_total)}`,
    `Phí giao hàng: ${VND(order.shipping_fee)}`,
    `Tổng thanh toán: ${VND(order.grand_total)}.`,
    `Giao đến: ${order.recipient_name}, ${order.address_detail}, ${order.ward}, ${order.province}.`,
  ].join("\n");
  return {
    to: recipient.email,
    subject: `Memoria Lab – Xác nhận đơn ${order.order_code}`,
    text,
    eventKey: confirmationEventKey(order.order_code),
  };
}

// Gọi sau commit. Không ném lỗi ra ngoài: kết quả đặt hàng không phụ thuộc việc gửi thư.
async function sendOrderConfirmation(order) {
  const eventKey = confirmationEventKey(order.order_code);
  if (!emailConfig.apiKey || !emailConfig.senderEmail) {
    return { queued: true, sent: false };
  }
  try {
    const recipient = await orderModel.claimConfirmation({ eventKey });
    if (!recipient) {
      const current = await orderModel.findConfirmationOutbox({ eventKey });
      return { queued: Boolean(current), sent: current?.status === "sent" };
    }
    await emailService.sendEmail(buildConfirmationMessage(order, recipient));
    await orderModel.markConfirmationSent({ eventKey: recipient.event_key });
    return { queued: true, sent: true };
  } catch (error) {
    await orderModel.markConfirmationFailed({ eventKey, errorCode: error.code }).catch(() => {});
    console.warn(`ORDER_CONFIRMATION_PENDING ${order.order_code}: ${error.code || "EMAIL_ERROR"}`);
    return { queued: true, sent: false };
  }
}

module.exports = { queueOrderConfirmation, sendOrderConfirmation, buildConfirmationMessage, confirmationEventKey };
