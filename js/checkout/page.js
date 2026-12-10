import { apiRequest } from "../core/api-client.js";
import { PROVINCES } from "./provinces.js";
import { selectCheckoutAddress } from "./address.js";
import { quoteCheckoutShipping, shippingFeeFor } from "./shipping.js";
import { applyCheckoutVoucher } from "./voucher.js";
import { PAYMENT_METHODS, selectCheckoutPayment, requestVnpayUrl } from "./payment.js";
import { submitCheckout } from "./submit.js";
import { computeTotals, renderCheckoutSummary, escapeHtml } from "./summary.js";
import { selectCheckoutLines } from "./selection.js";
// Quyên: trang checkout.html – đọc giỏ theo tài khoản, form người nhận, phí giao, mã giảm giá, đặt đơn rồi chuyển sang VNPay.
// Chưa đăng nhập thì quay về giỏ để đăng nhập; giỏ trống thì mời tiếp tục mua sắm.

const LOGIN_URL = "login.html?next=%2Fcart.html";

export async function mountCheckout(document) {
  const root = document.querySelector("[data-checkout-page]");
  if (!root) return;
  const form = root.querySelector("#checkout-form");
  const summary = root.querySelector("#checkout-summary");
  const message = root.querySelector("#checkout-message");
  const submitButton = root.querySelector("#checkout-submit");
  const voucherInput = root.querySelector("#voucher-code");
  const voucherButton = root.querySelector("#voucher-apply");
  const voucherNote = root.querySelector("#voucher-note");
  // serverTotals: bảng tiền server trả kèm PRICE_CHANGED; khách xem và bấm đặt lại thì gửi đúng tổng này.
  const state = { cart: null, quote: null, voucher: null, serverTotals: null };

  const say = (text, tone = "error") => {
    message.textContent = text || "";
    message.className = `checkout-message checkout-message--${tone}`;
    message.hidden = !text;
  };

  function refresh() {
    const after = (state.cart?.subtotal || 0) - (state.voucher?.discountTotal || 0);
    const server = state.serverTotals;
    const totals = server
      ? { subtotal: server.subtotal, discountTotal: server.discount_total, shippingFee: server.shipping_fee, grandTotal: server.grand_total }
      : computeTotals(state.cart, state.voucher, shippingFeeFor(state.quote, after));
    summary.innerHTML = renderCheckoutSummary(state.cart, totals);
    submitButton.disabled = totals.grandTotal === null || !state.cart?.items.length;
    return totals;
  }

  async function loadCart() {
    try {
      const { data } = await apiRequest("cart", { cache: "no-store" });
      // Chỉ thanh toán các dòng đã chọn ở giỏ và đã hoàn thiện; dòng thiếu ảnh vẫn nằm ở giỏ.
      state.cart = selectCheckoutLines(data);
    } catch (error) {
      if (error.status === 401) {
        document.defaultView.location.href = LOGIN_URL;
        return false;
      }
      say(error.message);
      return false;
    }
    if (!state.cart.items.length) {
      root.querySelector("#checkout-layout").hidden = true;
      root.querySelector("#checkout-empty").hidden = false;
      return false;
    }
    return true;
  }

  // Ô chọn tỉnh/thành và phương thức thanh toán.
  const select = form.elements.province_code;
  const sorted = [...PROVINCES].sort((a, b) => a.name.localeCompare(b.name, "vi"));
  select.insertAdjacentHTML("beforeend", sorted.map((p) => `<option value="${p.code}">${escapeHtml(p.name)}</option>`).join(""));
  root.querySelector("#payment-options").innerHTML = PAYMENT_METHODS.map((m, index) => `
    <label class="checkout-radio${m.enabled ? "" : " is-disabled"}">
      <input type="radio" name="payment_method" value="${m.value}" ${index === 0 ? "checked" : ""} ${m.enabled ? "" : "disabled"}>
      <span>${escapeHtml(m.label)}</span>
    </label>`).join("");

  select.addEventListener("change", async () => {
    state.quote = null;
    state.serverTotals = null;
    refresh();
    if (!select.value) return;
    try {
      state.quote = await quoteCheckoutShipping(select.value);
      say("");
    } catch (error) {
      say(error.message);
    }
    refresh();
  });

  voucherButton.addEventListener("click", async () => {
    voucherNote.textContent = "";
    state.serverTotals = null;
    voucherButton.disabled = true;
    try {
      state.voucher = await applyCheckoutVoucher(voucherInput.value, select.value, state.cart.cart_item_ids);
      voucherNote.textContent = state.voucher ? `Đã áp dụng ${state.voucher.code}.` : "";
      voucherNote.className = "checkout-field__hint checkout-field__hint--ok";
    } catch (error) {
      state.voucher = null;
      voucherNote.textContent = error.message;
      voucherNote.className = "checkout-field__hint checkout-field__hint--error";
    } finally {
      voucherButton.disabled = false;
      refresh();
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    form.querySelectorAll("[data-error-for]").forEach((node) => { node.textContent = ""; });
    const values = Object.fromEntries(new FormData(form).entries());
    const { body, errors } = selectCheckoutAddress(values);
    for (const [field, text] of Object.entries(errors)) {
      const slot = form.querySelector(`[data-error-for="${field}"]`);
      if (slot) slot.textContent = text;
    }
    if (Object.keys(errors).length) {
      say("Vui lòng kiểm tra lại thông tin nhận hàng.");
      form.querySelector(`[name="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }
    const totals = refresh();
    try {
      body.payment_method = selectCheckoutPayment(values.payment_method);
    } catch (error) {
      say(error.message);
      return;
    }
    if (state.voucher) body.voucher_code = state.voucher.code;
    body.cart_item_ids = state.cart.cart_item_ids;
    body.expected_total = totals.grandTotal;

    submitButton.disabled = true;
    submitButton.textContent = "Đang đặt hàng…";
    say("");
    try {
      const order = await submitCheckout(body);
      const resultUrl = `order-result.html?order=${encodeURIComponent(order.order_id)}`;
      // Đơn đã tạo (chờ thanh toán). Xin link VNPay; nếu cổng chưa sẵn sàng thì sang trang kết quả để thanh toán lại.
      submitButton.textContent = "Đang chuyển sang VNPay…";
      const payUrl = await requestVnpayUrl(order.order_id).catch(() => null);
      document.defaultView.location.href = payUrl || `${resultUrl}&pay=retry`;
    } catch (error) {
      if (error.status === 401) {
        document.defaultView.location.href = LOGIN_URL;
        return;
      }
      if (["PRICE_CHANGED", "CART_EMPTY", "ORDER_ITEM_UNAVAILABLE", "CART_SELECTION_CHANGED", "CART_DESIGN_NOT_READY"].includes(error.code)) {
        // Giá hoặc giỏ đã đổi: tải lại giỏ; với PRICE_CHANGED hiện đúng bảng tiền server vừa tính để khách xác nhận.
        await loadCart();
        if (select.value) state.quote = await quoteCheckoutShipping(select.value).catch(() => null);
        state.serverTotals = error.code === "PRICE_CHANGED" && error.details ? error.details : null;
        refresh();
      }
      say(state.serverTotals ? `${error.message} Bấm "Đặt hàng và thanh toán" để xác nhận tổng mới.` : error.message);
      submitButton.disabled = false;
    } finally {
      submitButton.textContent = "Đặt hàng và thanh toán";
    }
  });

  if (await loadCart()) refresh();
}
