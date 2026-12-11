import { apiRequest } from "../core/api-client.js";
import { formatVnd, escapeHtml } from "./summary.js";
import { requestVnpayUrl } from "./payment.js";
// Quyên: trang order-result.html – kết quả đặt hàng đọc từ server (GET /api/orders/:orderId).
// Không hiển thị "thành công" nếu server không trả được đơn.

// Nhóm đã bỏ bước duyệt thiết kế (QUY TẮC THIẾT KẾ 10/12). Trạng thái xử lý và trạng thái thanh toán hiển thị riêng.
const STATUS_TEXT = {
  awaiting_payment: "Chờ thanh toán",
  approved: "Chờ sản xuất",
  in_production: "Đang sản xuất",
  handed_over: "Đang giao hàng",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const PAYMENT_TEXT = { VNPAY: "VNPay" };
const PAID_TEXT = { unpaid: "Chưa thanh toán", paid: "Đã thanh toán", needs_review: "Đang kiểm tra thanh toán" };

export async function mountOrderResult(document) {
  const root = document.querySelector("[data-order-result-page]");
  if (!root) return;
  const box = root.querySelector("#order-result");
  const params = new URL(document.defaultView.location.href).searchParams;
  const orderId = params.get("order");
  const retry = params.get("pay") === "retry";
  if (!/^\d+$/.test(orderId || "")) {
    box.innerHTML = '<p class="checkout-message checkout-message--error">Không tìm thấy đơn hàng.</p>';
    return;
  }
  try {
    const { data: order } = await apiRequest(`orders/${orderId}`, { cache: "no-store" });
    // Đơn VNPay chưa trả tiền: cho thanh toán lại trong 24 giờ. Trạng thái "đã thanh toán" chỉ lấy từ server (IPN của Vũ Huy).
    const waiting = order.order_status === "awaiting_payment" && order.payment_status === "unpaid";
    // "Đặt hàng thành công" (có mã đơn) khác "Thanh toán thành công" (chỉ khi server đã ghi nhận paid) — QUY TẮC 3.2.
    const paid = order.payment_status === "paid";
    const items = order.items.map((item) => `
      <li class="checkout-line"><div><p class="checkout-line__name">${escapeHtml(item.product_name)} <span>× ${Number(item.quantity)}</span></p></div>
      <span class="checkout-line__total">${formatVnd(item.line_total)}</span></li>`).join("");
    box.innerHTML = `
      <div class="order-result__head">
        <div class="order-result__icon${waiting ? " order-result__icon--wait" : ""}" aria-hidden="true">${waiting ? "!" : "✓"}</div>
        <h1 class="order-result__title">${paid ? "Thanh toán thành công" : waiting ? "Đặt hàng thành công – chưa thanh toán" : "Đặt hàng thành công"}</h1>
        <p class="order-result__code">Mã đơn <strong>${escapeHtml(order.order_code)}</strong></p>
        <p class="order-result__status">${escapeHtml(STATUS_TEXT[order.order_status] || order.order_status)} · ${escapeHtml(PAYMENT_TEXT[order.payment_method] || order.payment_method)} · ${escapeHtml(PAID_TEXT[order.payment_status] || order.payment_status)}</p>
      </div>
      <ul class="checkout-lines">${items}</ul>
      <dl class="cart-summary__list">
        <div class="cart-summary__row"><dt>Tiền hàng</dt><dd>${formatVnd(order.subtotal)}</dd></div>
        ${order.discount_total ? `<div class="cart-summary__row"><dt>Giảm giá</dt><dd>−${formatVnd(order.discount_total)}</dd></div>` : ""}
        <div class="cart-summary__row"><dt>Phí giao hàng</dt><dd>${order.shipping_fee ? formatVnd(order.shipping_fee) : "Miễn phí"}</dd></div>
        <div class="cart-summary__row cart-summary__row--total"><dt>Tổng thanh toán</dt><dd>${formatVnd(order.grand_total)}</dd></div>
      </dl>
      <p class="order-result__address"><strong>Giao đến:</strong> ${escapeHtml(order.recipient_name)} · ${escapeHtml(order.recipient_phone)}<br>
        ${escapeHtml([order.address_detail, order.ward, order.district, order.province].filter(Boolean).join(", "))}</p>
      <p class="order-result__next">${waiting
        ? "Đơn đã có mã nhưng chưa được thanh toán. Vui lòng thanh toán VNPay trong 24 giờ. Thiết kế chỉ bị khóa sau khi thanh toán thành công."
        : paid
          ? "Đã ghi nhận thanh toán. Thiết kế của đơn đã được khóa, không chỉnh sửa được nữa. Ảnh thành phẩm tải được khi cửa hàng chuẩn bị xong."
          : "Vui lòng xem trạng thái thanh toán ở trên. Email xác nhận được gửi tới địa chỉ email của tài khoản."}</p>
      <p class="checkout-message checkout-message--error" data-pay-message ${retry && waiting ? "" : "hidden"}>Chưa mở được cổng VNPay. Vui lòng bấm Tiếp tục thanh toán để thử lại trên chính đơn này.</p>
      <div class="order-result__actions">
        ${waiting ? '<button class="btn btn--primary" type="button" data-pay-now>Tiếp tục thanh toán</button>' : ""}
        <a class="btn ${waiting ? "btn--secondary" : "btn--primary"}" href="products.html">Tiếp tục mua sắm</a>
      </div>`;
    const payButton = box.querySelector("[data-pay-now]");
    payButton?.addEventListener("click", async () => {
      const message = box.querySelector("[data-pay-message]");
      payButton.disabled = true;
      payButton.textContent = "Đang chuyển sang VNPay…";
      try {
        document.defaultView.location.href = await requestVnpayUrl(order.order_id);
      } catch (error) {
        message.textContent = error.message;
        message.hidden = false;
        payButton.disabled = false;
        payButton.textContent = "Tiếp tục thanh toán";
      }
    });
  } catch (error) {
    if (error.status === 401) {
      document.defaultView.location.href = "login.html?next=%2Fcart.html";
      return;
    }
    box.innerHTML = `<p class="checkout-message checkout-message--error">${escapeHtml(error.message)}</p>`;
  }
}
