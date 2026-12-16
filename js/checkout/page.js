import { editAccountAddresses, savedAddressDetail } from "../account/addresses.js";
import { apiRequest } from "../core/api-client.js";
import { mountWardSelect } from "../shipping/ward-select.js";
import { PROVINCES } from "./provinces.js";
import { selectCheckoutAddress } from "./address.js";
import { quoteCheckoutShipping, shippingFeeFor } from "./shipping.js";
import { applyCheckoutVoucher } from "./voucher.js";
import { PAYMENT_METHODS, selectCheckoutPayment, requestVnpayUrl } from "./payment.js";
import { submitCheckout } from "./submit.js";
import { formatVnd, computeTotals, renderCheckoutSummary, escapeHtml } from "./summary.js";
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
  const review = root.querySelector("#checkout-review");
  const reviewHint = root.querySelector("#checkout-review-hint");
  const VOUCHER_KEY = "memoria_checkout_voucher";
  // serverTotals: bảng tiền server trả kèm PRICE_CHANGED; khách xem và bấm đặt lại thì gửi đúng tổng này.
  const state = { cart: null, quote: null, voucher: null, serverTotals: null, voucherCode: "", voucherError: "" };
  const NETWORK_TEXT = "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  const say = (text, tone = "error") => {
    message.textContent = text || "";
    message.className = `checkout-message checkout-message--${tone}`;
    message.hidden = !text;
  };
  // Lỗi mạng (fetch không tới được server) không có mã HTTP: báo bằng câu tiếng Việt thay cho "Failed to fetch".
  const errorText = (error) => (error && !error.status && (error.name === "TypeError" || /fetch|network/i.test(error.message || "")))
    ? NETWORK_TEXT : error?.message;
  document.defaultView.addEventListener("online", () => { if (message.textContent === NETWORK_TEXT) say(""); });

  let totalReady = false;
  let submitting = false;
  const touched = new Set();
  const slots = [...form.querySelectorAll("[data-error-for]")];
  for (const slot of slots) {
    const key = slot.dataset.errorFor;
    slot.id = "checkout-error-" + key;
    slot.setAttribute("aria-live", "polite");
    const field = form.elements[key];
    const describedBy = field.getAttribute("aria-describedby");
    field.setAttribute("aria-describedby", [describedBy, slot.id].filter(Boolean).join(" "));
  }

  function updateSubmitButton() {
    const values = Object.fromEntries(new document.defaultView.FormData(form));
    const { errors } = selectCheckoutAddress(values);
    for (const slot of slots) {
      const key = slot.dataset.errorFor;
      const error = touched.has(key) && errors[key] || "";
      if (slot.textContent !== error) slot.textContent = error;
      form.elements[key].setAttribute("aria-invalid", String(Boolean(error)));
    }
    const ready = Object.keys(errors).length === 0 && totalReady && Boolean(state.cart?.items.length);
    // Chỉ cho đặt khi khách đã đánh dấu ô xác nhận; form đủ mà chưa đánh dấu thì nhắc ngay dưới ô.
    if (reviewHint) reviewHint.hidden = !ready || review?.checked !== false;
    submitButton.disabled = submitting || !ready || review?.checked === false;
  }
  review?.addEventListener("change", () => updateSubmitButton());

  function validateField(event) {
    if (event.isComposing) return;
    touched.add(event.target.name);
    updateSubmitButton();
  }
  for (const type of ["input", "change", "focusout"]) form.addEventListener(type, validateField);

  const previews = new Map();
  function loadPreviews() {
    for (const img of summary.querySelectorAll("[data-preview-file]")) {
      const id = img.dataset.previewFile;
      if (!previews.has(id)) {
        previews.set(id, apiRequest("uploads/" + id).then(result => result.data?.url));
      }
      previews.get(id).then(url => {
        if (!url || !img.isConnected) return;
        const fallback = img.getAttribute("src");
        img.addEventListener("error", () => {
          previews.delete(id);
          if (fallback) img.src = fallback;
          else img.remove();
        }, { once: true });
        img.src = url;
      }).catch(() => previews.delete(id));
    }
  }

  function refresh() {
    const after = (state.cart?.subtotal || 0) - (state.voucher?.discountTotal || 0);
    const server = state.serverTotals;
    const totals = server
      ? { subtotal: server.subtotal, discountTotal: server.discount_total, shippingFee: server.shipping_fee, grandTotal: server.grand_total }
      : computeTotals(state.cart, state.voucher, shippingFeeFor(state.quote, after));
    summary.innerHTML = renderCheckoutSummary(state.cart, totals, state.voucher?.code);
    loadPreviews();
    submitButton.dataset.label = totals.grandTotal == null ? "Đặt hàng và thanh toán" : "Đặt hàng · " + formatVnd(totals.grandTotal);
    if (!submitting) submitButton.textContent = submitButton.dataset.label;
    renderVoucher(totals.discountTotal);
    totalReady = totals.grandTotal != null;
    updateSubmitButton();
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
      say(errorText(error));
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
  const wardSelect = mountWardSelect({
    province: select, ward: form.elements.ward_code, status: form.querySelector("#checkout-ward-status"),
  });
  root.querySelector("#payment-options").innerHTML = PAYMENT_METHODS.map((m, index) => `
    <label class="checkout-radio${m.enabled ? "" : " is-disabled"}">
      <input type="radio" name="payment_method" value="${m.value}" ${index === 0 ? "checked" : ""} ${m.enabled ? "" : "disabled"}>
      <span><strong>${escapeHtml(m.label)}</strong><small>Thẻ ATM hoặc quét mã QR. Đơn được giữ 24 giờ chờ thanh toán.</small></span>
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <rect x="12" y="15" width="20" height="14" rx="2"/><path d="M12 20h20"/>
      </svg>
    </label>`).join("");

  const saved = form.querySelector("#saved-address");
  const addressFields = ["recipient_name", "recipient_phone", "address_detail", "province_code", "ward_code"];
  form.addEventListener("input", (event) => {
    if (addressFields.includes(event.target.name)) saved.value = "";
  });
  function showSavedAddresses({ data }) {
    if (!data.addresses.length) return;
    for (const address of data.addresses) {
      const option = document.createElement("option");
      option.value = address.address_id;
      option.textContent = [address.is_default && "Mặc định", address.recipient_name, address.phone,
        savedAddressDetail(address), address.ward, address.province_name].filter(Boolean).join(" · ");
      saved.append(option);
    }
    saved.hidden = false;
    saved.nextElementSibling.hidden = true;
    async function fillSavedAddress() {
      const address = data.addresses.find(item => String(item.address_id) === saved.value);
      if (!address) return;
      for (const key of ["recipient_name", "province_code"]) {
        form.elements[key].value = address[key] || "";
      }
      form.elements.recipient_phone.value = address.phone;
      form.elements.address_detail.value = savedAddressDetail(address);
      touched.delete("ward_code");
      for (const field of form.querySelectorAll("[required]:not([name=ward_code])")) touched.add(field.name);
      select.dispatchEvent(new document.defaultView.Event("change", { bubbles: true }));
      const loadingWards = wardSelect.ready;
      if (!await loadingWards || loadingWards !== wardSelect.ready) return;
      const found = address.ward_code
        ? await wardSelect.select(address.ward_code)
        : await wardSelect.selectByName(address.ward);
      if (!found && loadingWards === wardSelect.ready) {
        wardSelect.hint("Vui lòng chọn lại phường/xã theo danh mục hiện hành.");
      }
    }
    saved.addEventListener("change", fillSavedAddress);
    const preferred = data.addresses.find(address => address.is_default);
    if (preferred && !addressFields.some(key => form.elements[key].value)) {
      saved.value = String(preferred.address_id);
      return fillSavedAddress();
    }
  }

  apiRequest("auth/me", { cache: "no-store" }).then(({ data }) => {
    if (!data?.email) return;
    const email = form.querySelector("#checkout-email");
    email.querySelector("input").value = data.email;
    email.hidden = false;
  }).catch(() => { /* Email chỉ dùng để hiển thị. */ });

  let voucherVersion = 0;
  let restoreVoucher = false;
  let quoteVersion = 0;
  select.addEventListener("change", async () => {
    const version = ++quoteVersion;
    state.quote = null;
    state.serverTotals = null;
    refresh();
    if (!select.value) return;
    try {
      const quote = await quoteCheckoutShipping(select.value);
      if (version !== quoteVersion) return;
      state.quote = quote;
      say("");
      if (restoreVoucher && state.voucherCode && !state.voucher) await applyVoucher(state.voucherCode);
    } catch (error) {
      if (version !== quoteVersion) return;
      say(errorText(error));
    }
    refresh();
  });

  function renderVoucher(discount) {
    summary.querySelector("#checkout-voucher").innerHTML = document.defaultView.MemoriaVoucherView({
      id: "voucher-code", code: state.voucher?.code || state.voucherCode,
      discount: state.voucher ? discount : null, error: state.voucherError,
      escapeHtml, formatMoney: formatVnd,
    });
  }

  async function applyVoucher(code) {
    restoreVoucher = false;
    const version = ++voucherVersion;
    state.serverTotals = null;
    state.voucherError = "";
    try {
      const result = await applyCheckoutVoucher(code, select.value, state.cart.cart_item_ids);
      if (version !== voucherVersion) return;
      state.voucher = result;
      try { if (state.voucher) sessionStorage.setItem(VOUCHER_KEY, state.voucher.code); } catch { /* bỏ qua */ }
    } catch (error) {
      if (version !== voucherVersion) return;
      state.voucher = null;
      state.voucherError = error.message;
    }
    refresh();
  }

  summary.addEventListener("input", (event) => {
    if (event.target.id !== "voucher-code") return;
    voucherVersion++;
    restoreVoucher = false;
    state.voucherCode = event.target.value;
    try { sessionStorage.removeItem(VOUCHER_KEY); } catch { /* bỏ qua */ }
    if (!state.voucher && !state.voucherError) return;
    state.voucher = null;
    state.voucherError = "";
    state.serverTotals = null;
    document.defaultView.MemoriaVoucherView.refreshWhileEditing(event.target, refresh);
  });
  summary.addEventListener("submit", (event) => {
    if (!event.target.closest("[data-voucher-form]")) return;
    event.preventDefault();
    applyVoucher(state.voucherCode);
  });
  summary.addEventListener("click", (event) => {
    if (!event.target.closest("[data-voucher-remove]")) return;
    state.voucher = null;
    state.voucherCode = "";
    state.voucherError = "";
    state.serverTotals = null;
    try { sessionStorage.removeItem(VOUCHER_KEY); } catch { /* bỏ qua */ }
    refresh();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    updateSubmitButton();
    if (review && !review.checked) {
      say("Vui lòng đánh dấu ô xác nhận đã kiểm tra sản phẩm và thông tin nhận hàng.");
      review.focus();
      return;
    }
    if (submitButton.disabled) return;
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

    submitting = true;
    updateSubmitButton();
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
      if (String(error.code).startsWith("VOUCHER_")) {
        state.voucher = null;
        state.voucherError = error.message;
        state.serverTotals = null;
        try { sessionStorage.removeItem(VOUCHER_KEY); } catch { /* bỏ qua */ }
        await loadCart();
        if (select.value) state.quote = await quoteCheckoutShipping(select.value).catch(() => null);
        refresh();
      }
      if (["WARD_NOT_FOUND", "WARD_PROVINCE_MISMATCH"].includes(error.code)) await wardSelect.reload();
      if (["PRICE_CHANGED", "CART_EMPTY", "ORDER_ITEM_UNAVAILABLE", "CART_SELECTION_CHANGED", "CART_DESIGN_NOT_READY"].includes(error.code)) {
        // Giá hoặc giỏ đã đổi: tải lại giỏ; với PRICE_CHANGED hiện đúng bảng tiền server vừa tính để khách xác nhận.
        await loadCart();
        if (select.value) state.quote = await quoteCheckoutShipping(select.value).catch(() => null);
        state.serverTotals = error.code === "PRICE_CHANGED" && error.details ? error.details : null;
        refresh();
      }
      say(state.serverTotals ? `${error.message} Bấm nút đặt hàng để xác nhận tổng mới.` : errorText(error));
      submitting = false;
      updateSubmitButton();
    } finally {
      submitButton.textContent = submitButton.dataset.label;
    }
  });

  try { state.voucherCode = sessionStorage.getItem(VOUCHER_KEY) || ""; } catch { state.voucherCode = ""; }
  restoreVoucher = Boolean(state.voucherCode);
  const addressBook = editAccountAddresses().catch(() => null);
  if (await loadCart()) {
    refresh();
    addressBook.then(result => {
      if (result) return showSavedAddresses(result);
      saved.nextElementSibling.textContent = "Xem sổ địa chỉ";
    }).catch(() => { saved.nextElementSibling.textContent = "Xem sổ địa chỉ"; });
  }
}
