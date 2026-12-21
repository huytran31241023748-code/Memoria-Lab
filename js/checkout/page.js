import { editAccountAddresses, savedAddressDetail } from "../account/addresses.js";
import { apiRequest } from "../core/api-client.js";
import { mountWardSelect } from "../shipping/ward-select.js";
import { PROVINCES } from "./provinces.js";
import { selectCheckoutAddress } from "./address.js";
import { quoteCheckoutShipping, shippingFeeFor } from "./shipping.js";
import { applyCheckoutVoucher, loadCheckoutWallet } from "./voucher.js";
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
  const recipientToggle = form.querySelector(".checkout-recipient-toggle");
  const recipientFields = form.querySelector("#checkout-recipient-fields");
  // Chỉ ẩn các ô nhập, giữ nguyên dữ liệu và thẻ địa chỉ đã lưu.
  function setRecipientCollapsed(collapsed) {
    recipientFields.hidden = collapsed;
    recipientToggle.setAttribute("aria-expanded", String(!recipientFields.hidden));
    recipientToggle.setAttribute("aria-label", recipientFields.hidden
      ? "Mở rộng thông tin người nhận" : "Thu gọn thông tin người nhận");
  }
  recipientToggle.addEventListener("click", () => setRecipientCollapsed(!recipientFields.hidden));
  document.defaultView.matchMedia?.("(width < 768px)")?.addEventListener?.("change", (event) => {
    if (!event.matches) setRecipientCollapsed(false);
  });
  const summary = root.querySelector("#checkout-summary");
  const summaryCard = summary.closest(".checkout-summary");
  const siteHeader = document.querySelector(".site-header");
  const message = root.querySelector("#checkout-message");
  const submitButton = root.querySelector("#checkout-submit");
  const actions = root.querySelector(".checkout-actions");
  // Khi cuộn tới phần thanh toán, trả nút về tổng kết để không che thẻ VNPay.
  const paymentCard = root.querySelector("#payment-options").closest("fieldset");
  const view = document.defaultView;
  function syncSummaryPosition() {
    const top = Math.ceil(siteHeader?.getBoundingClientRect().height || 0) + 12;
    const height = summaryCard.getBoundingClientRect().height;
    // Chỉ giữ khung dưới đầu trang khi cả khung vừa màn hình. Mở nhiều dòng hoặc ví mã dài
    // sẽ trả khung về luồng cuộn của trang để khách vẫn đọc được toàn bộ nội dung.
    summaryCard.style.setProperty("--checkout-summary-top", `${top}px`);
    summaryCard.classList.toggle(
      "checkout-summary--sticky",
      view.innerWidth > 768 && height > 0 && top + height + 12 <= view.innerHeight,
    );
  }
  function syncOrderBar() {
    const pin = view.innerWidth <= 600 && paymentCard.getBoundingClientRect().top > view.innerHeight;
    actions.classList.toggle("is-pinned", pin);
  }
  view.addEventListener("scroll", syncOrderBar, { passive: true });
  view.addEventListener("resize", syncOrderBar);
  view.addEventListener("resize", syncSummaryPosition);
  if (view.ResizeObserver) {
    new view.ResizeObserver(syncOrderBar).observe(form);
    const summaryObserver = new view.ResizeObserver(syncSummaryPosition);
    summaryObserver.observe(summaryCard);
    if (siteHeader) summaryObserver.observe(siteHeader);
  }
  const amount = root.querySelector("#checkout-actions-amount");
  const orderLabel = submitButton.textContent;
  const review = root.querySelector("#checkout-review");
  const reviewHint = root.querySelector("#checkout-review-hint");
  const VOUCHER_KEY = "memoria_checkout_voucher";
  // serverTotals: bảng tiền server trả kèm PRICE_CHANGED; khách xem và bấm đặt lại thì gửi đúng tổng này.
  const state = { cart: null, quote: null, voucher: null, serverTotals: null, voucherCode: "", voucherError: "" };
  const NETWORK_TEXT = "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  const say = (text, retry = null) => {
    message.textContent = text || "";
    message.className = "checkout-message checkout-message--error";
    message.hidden = !text;
    // Chỉ thử lại thao tác đọc dữ liệu, không tự gửi lại đơn hàng.
    if (text && retry) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Thử lại";
      button.addEventListener("click", retry, { once: true });
      message.append(button);
    }
  };
  // Lỗi mạng (fetch không tới được server) không có mã HTTP: báo bằng câu tiếng Việt thay cho "Failed to fetch".
  const errorText = (error) => (error && !error.status && (error.name === "TypeError" || /fetch|network/i.test(error.message || "")))
    ? NETWORK_TEXT : error?.message;
  document.defaultView.addEventListener("online", () => { if (message.textContent === NETWORK_TEXT) say(""); });

  let totalReady = false;
  let shippingHint = "Chọn địa chỉ để tính phí";
  let submitting = false;
  const touched = new Set();
  const slots = [...form.querySelectorAll("[data-error-for]")];
  for (const slot of slots) {
    const key = slot.dataset.errorFor;
    slot.id = "checkout-error-" + key;
    slot.setAttribute("aria-live", "polite");
    const field = form.elements[key];
    // Chỉ hiện lỗi sau khi rời ô lần đầu. Khi sửa, kiểm tra lại ngay theo dữ liệu đang nhập.
    field.addEventListener("blur", () => {
      touched.add(key);
      updateSubmitButton();
    });
    const describedBy = field.getAttribute("aria-describedby");
    field.setAttribute("aria-describedby", [describedBy, slot.id].filter(Boolean).join(" "));
  }

  function fieldMessage(key, error) {
    if (key === "recipient_name" && error?.startsWith("Nhập tên người nhận bằng chữ.")) {
      return "Vui lòng nhập đúng định dạng";
    }
    if (key !== "recipient_phone" || !error) return error;
    return form.elements.recipient_phone.value.trim()
      ? "Vui lòng nhập đúng định dạng"
      : "Vui lòng nhập số điện thoại.";
  }

  function updateSubmitButton() {
    const values = Object.fromEntries(new document.defaultView.FormData(form));
    const { errors } = selectCheckoutAddress(values);
    for (const slot of slots) {
      const key = slot.dataset.errorFor;
      const error = touched.has(key) && fieldMessage(key, errors[key]) || "";
      if (slot.textContent !== error) slot.textContent = error;
      form.elements[key].setAttribute("aria-invalid", String(Boolean(error)));
    }
    const ready = Object.keys(errors).length === 0 && totalReady && Boolean(state.cart?.items.length);
    submitButton.disabled = submitting || !ready || review?.checked === false;
    if (reviewHint) {
      const reason = !submitButton.disabled || submitting ? ""
        : Object.keys(errors).length ? "Vui lòng kiểm tra và điền đủ thông tin nhận hàng."
        : !totalReady ? shippingHint
        : "Vui lòng xác nhận đã kiểm tra sản phẩm và thông tin nhận hàng.";
      if (reviewHint.textContent !== reason) reviewHint.textContent = reason;
      reviewHint.hidden = !reason;
    }
  }
  review?.addEventListener("change", () => updateSubmitButton());

  function validateField(event) {
    if (event.isComposing) return;
    if (!event.target.required) touched.add(event.target.name);
    updateSubmitButton();
  }
  for (const type of ["input", "change"]) form.addEventListener(type, validateField);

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
    // Giữ trạng thái mở và điểm đặt bàn phím khi bảng tiền được cập nhật.
    const extra = summary.querySelector(".checkout-extra-lines");
    const toggleFocused = extra?.firstElementChild === document.activeElement;
    summary.innerHTML = renderCheckoutSummary(state.cart, totals, state.voucher?.code, shippingHint, extra?.open);
    if (toggleFocused) summary.querySelector(".checkout-extra-lines > summary")?.focus({ preventScroll: true });
    loadPreviews();
    actions.hidden = !state.cart?.items.length;
    amount.textContent = totals.grandTotal == null ? "—" : formatVnd(totals.grandTotal);
    renderVoucher(totals.discountTotal);
    totalReady = totals.grandTotal != null;
    updateSubmitButton();
    syncSummaryPosition();
    return totals;
  }

  async function loadCart(retry = null) {
    try {
      const { data } = await apiRequest("cart", { cache: "no-store" });
      // Chỉ thanh toán các dòng đã chọn ở giỏ và đã hoàn thiện; dòng thiếu ảnh vẫn nằm ở giỏ.
      state.cart = selectCheckoutLines(data);
    } catch (error) {
      if (error.status === 401) {
        document.defaultView.location.href = LOGIN_URL;
        return false;
      }
      say(errorText(error) || "Không tải được giỏ hàng.", retry);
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
      <span><strong>${escapeHtml(m.label)}</strong><small>Thẻ ATM hoặc mã QR · Giữ đơn 24 giờ</small></span>
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <rect x="12" y="15" width="20" height="14" rx="2"/><path d="M12 20h20"/>
      </svg>
    </label>`).join("");

  const saved = form.querySelector("#saved-address");
  const addressFields = ["recipient_name", "recipient_phone", "address_detail", "province_code", "ward_code"];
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
    // Giữ bộ chọn gốc để khách dùng được bàn phím và danh sách của điện thoại.
    const label = form.querySelector('label[for="saved-address"]');
    label.className = "checkout-saved__card";
    const picker = document.createElement("span");
    picker.className = "checkout-saved__picker";
    saved.replaceWith(picker);
    picker.append(saved);
    const action = document.createElement("span");
    action.setAttribute("aria-hidden", "true");
    picker.append(action);
    function showAddressCard(address) {
      action.textContent = address ? "Đổi địa chỉ" : "Chọn địa chỉ";
      saved.setAttribute("aria-label", action.textContent);
      if (!address) {
        label.textContent = "Dùng địa chỉ đã lưu";
        return;
      }
      const contact = document.createElement("strong");
      contact.textContent = [address.recipient_name, address.phone].filter(Boolean).join(" · ");
      const location = document.createElement("small");
      location.textContent = [savedAddressDetail(address), address.ward, address.province_name].filter(Boolean).join(", ");
      label.replaceChildren(contact, location);
      if (address.is_default) {
        const status = document.createElement("span");
        status.textContent = "Mặc định";
        contact.after(status);
      }
    }
    showAddressCard(null);
    form.addEventListener("input", (event) => {
      if (!addressFields.includes(event.target.name) || !saved.value) return;
      saved.value = "";
      showAddressCard(null);
    });
    async function fillSavedAddress() {
      const address = data.addresses.find(item => String(item.address_id) === saved.value);
      showAddressCard(address);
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
  const walletView = document.defaultView.MemoriaVoucherWallet;
  let walletOpen = false;
  let walletCart = null;
  let walletData = null;
  let quoteVersion = 0;
  select.addEventListener("change", loadShipping);
  async function loadShipping() {
    const version = ++quoteVersion;
    if (message.querySelector("button")) say("");
    shippingHint = select.value ? "Đang tính phí…" : "Chọn địa chỉ để tính phí";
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
      if (!state.quote) shippingHint = "Chưa lấy được phí vận chuyển";
      say(errorText(error) || "Không tải được phí vận chuyển.", loadShipping);
    }
    refresh();
  }

  function walletPanel() {
    if (!walletData) return '<p role="status">Đang tải mã giảm giá…</p>';
    const { vouchers, previews } = walletData;
    return walletView.renderPanel({
      vouchers, previews, best: walletView.pickBest(vouchers, previews),
      applied: state.voucher?.code || (restoreVoucher ? state.voucherCode : ""),
      money: formatVnd, hasSelection: true,
      productName: id => state.cart.items.find(item => Number(item.product_id) === Number(id))?.product_name || `Sản phẩm #${id}`,
    });
  }

  // Chỉ tải ví khi khách mở, không thay ô mã đang nhập khi dữ liệu về.
  async function openWallet() {
    const cart = state.cart;
    if (!cart?.items.length || walletCart === cart) return;
    walletCart = cart;
    walletData = null;
    try {
      const data = await loadCheckoutWallet(cart.cart_item_ids);
      if (cart !== state.cart) return;
      walletData = data;
      const panel = summary.querySelector(".cart-voucher__wallet");
      if (panel) panel.innerHTML = walletPanel();
    } catch {
      if (cart !== state.cart) return;
      walletCart = null;
      const panel = summary.querySelector(".cart-voucher__wallet");
      if (panel) panel.textContent = "Không tải được ví mã. Bạn có thể nhập mã bên dưới hoặc mở lại ví.";
    }
  }

  function renderVoucher(discount) {
    if (walletOpen) openWallet();
    summary.querySelector("#checkout-voucher").innerHTML = document.defaultView.MemoriaVoucherView({
      id: "voucher-code", code: state.voucher?.code || state.voucherCode,
      discount: state.voucher ? discount : null, error: state.voucherError,
      wallet: walletView ? { open: walletOpen, panel: walletCart === state.cart ? walletPanel() : "" } : null,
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
  function clearVoucher() {
    voucherVersion++;
    restoreVoucher = false;
    state.voucher = null;
    state.voucherCode = "";
    state.voucherError = "";
    state.serverTotals = null;
    try { sessionStorage.removeItem(VOUCHER_KEY); } catch { /* bỏ qua */ }
    refresh();
  }
  summary.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-wallet-toggle]");
    if (toggle) {
      const buttonTop = toggle.getBoundingClientRect().top;
      walletOpen = !walletOpen;
      toggle.setAttribute("aria-expanded", String(walletOpen));
      summary.querySelector(".cart-voucher__wallet").hidden = !walletOpen;
      if (walletOpen) {
        // Giữ nút mở ví tại vị trí khách vừa bấm khi khung rời chế độ bám màn hình.
        const shift = toggle.getBoundingClientRect().top - buttonTop;
        if (Math.abs(shift) > 1) view.scrollBy({ top: shift, behavior: "instant" });
        openWallet();
      }
    }
    if (event.target.closest("[data-wallet-expand]")) openWallet();
    if (event.target.closest("[data-voucher-remove], [data-wallet-clear]")) clearVoucher();
  });
  summary.addEventListener("change", (event) => {
    const choice = event.target.closest("[data-wallet-choice]");
    if (!choice) return;
    if (!choice.checked) return clearVoucher();
    state.voucherCode = choice.value;
    applyVoucher(choice.value);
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
      if (slot) slot.textContent = fieldMessage(field, text);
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
      if (!submitting) submitButton.textContent = orderLabel;
    }
  });

  try { state.voucherCode = sessionStorage.getItem(VOUCHER_KEY) || ""; } catch { state.voucherCode = ""; }
  restoreVoucher = Boolean(state.voucherCode);
  const skeleton = root.querySelector(".checkout-skeleton");
  async function loadCheckout() {
    say("");
    skeleton.hidden = false;
    const addressBook = editAccountAddresses().catch(() => null);
    const loaded = await loadCart(loadCheckout);
    skeleton.hidden = true;
    if (!loaded) return;
    refresh();
    root.querySelector("#checkout-layout").hidden = false;
    syncOrderBar();
    syncSummaryPosition();
    addressBook.then(result => {
      if (result) return showSavedAddresses(result);
      saved.nextElementSibling.textContent = "Xem sổ địa chỉ";
    }).catch(() => { saved.nextElementSibling.textContent = "Xem sổ địa chỉ"; });
  }
  await loadCheckout();
}
