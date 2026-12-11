/* Memoria Lab – Quyên: giỏ hàng theo tài khoản trên trang cart.html.
 * - Đã đăng nhập: đọc giỏ từ server (GET /api/cart), đổi số lượng/xóa qua API; tải lại trang hay đổi máy vẫn còn.
 *   Giá, phụ thu, thành tiền lấy từ server, không tính ở trình duyệt.
 * - Chưa đăng nhập (401): giữ giỏ trình duyệt hiện có và nhắc đăng nhập (trang đăng nhập của Quang).
 * - Không có backend (mở file tĩnh, kiểm thử DOM): không làm gì, giỏ cũ chạy như trước.
 * Mọi phần tử mới được tạo bằng JS để không đổi markup tĩnh của cart.html.
 */
(() => {
  "use strict";
  const ui = (window.MemoriaCartUI ||= {});
  const format = window.MemoriaFormat || {};
  const money = (value) => (format.formatMoney ? format.formatMoney(value) : `${value} đ`);
  const escape = (value) => (format.escapeHtml ? format.escapeHtml(value) : String(value ?? ""));
  const LOGIN_URL = "login.html?next=%2Fcart.html";
  const state = { mode: "unknown", cart: null, busy: false, selected: null };

  async function callApi(path, options = {}) {
    const response = await fetch(`/api/${path}`, {
      credentials: "same-origin",
      cache: "no-store",
      headers: options.body ? { "Content-Type": "application/json" } : undefined,
      ...options,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success !== true) {
      const error = new Error(payload?.error?.message || "Không thể kết nối. Vui lòng thử lại.");
      error.status = response.status;
      error.code = payload?.error?.code || "HTTP_ERROR";
      throw error;
    }
    return payload.data;
  }

  function summaryBox() {
    return document.querySelector(".cart-summary");
  }

  // Thông báo ngay trên danh sách (đăng nhập, lỗi thao tác).
  function showNotice(html, tone = "info") {
    const heading = document.querySelector(".cart-heading");
    if (!heading) return;
    let notice = document.getElementById("cart-server-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "cart-server-notice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
      heading.insertAdjacentElement("afterend", notice);
    }
    notice.className = `cart-notice cart-notice--${tone}`;
    notice.innerHTML = html;
    notice.hidden = !html;
  }

  // Nút "Đặt hàng" và dòng ghi chú trong khung tổng kết.
  function ensureCheckoutAction() {
    const box = summaryBox();
    if (!box) return null;
    let action = document.getElementById("cart-checkout-action");
    if (!action) {
      action = document.createElement("div");
      action.id = "cart-checkout-action";
      action.className = "cart-checkout-action";
      box.appendChild(action);
    }
    return action;
  }

  function persistSelection() {
    try { sessionStorage.setItem('memoria_checkout_selection', JSON.stringify([...state.selected])); return true; }
    catch { showNotice('Không lưu được lựa chọn. Vui lòng cho phép lưu trữ rồi thử lại.', 'error'); return false; }
  }
  function renderCheckoutAction() {
    const action = ensureCheckoutAction();
    if (!action) return;
    if (state.mode === "server") {
      const selected = state.cart.items.filter(item => item.checkout_eligible && state.selected?.has(item.cart_item_id));
      const blocked = selected.length === 0;
      action.innerHTML = `
        <label><input type="checkbox" id="cart-select-all" ${selected.length && selected.length === state.cart.items.filter(i => i.checkout_eligible).length ? 'checked' : ''}> Chọn tất cả dòng đã hoàn thiện</label>
        <p class="cart-checkout-action__note">Chỉ thanh toán các dòng được chọn. Dòng chưa hoàn thiện vẫn được giữ trong giỏ.</p>
        <a class="btn btn--primary cart-summary__checkout${blocked ? ' is-disabled' : ''}" href="checkout.html"
          ${blocked ? 'aria-disabled="true" tabindex="-1"' : ''}>Thanh toán ${selected.length} dòng đã chọn</a>`;
      action.querySelector('#cart-select-all').addEventListener('change', event => {
        state.selected = new Set(event.target.checked ? state.cart.items.filter(i => i.checkout_eligible).map(i => i.cart_item_id) : []);
        persistSelection(); renderServerCart();
      });
      action.querySelector('a').addEventListener('click', event => {
        if (blocked || !persistSelection()) event.preventDefault();
      });
    } else if (state.mode === "guest") {
      action.innerHTML = `
        <p class="cart-checkout-action__note">Đăng nhập để lưu giỏ theo tài khoản và đặt hàng.</p>
        <a class="btn btn--primary cart-summary__checkout" href="${LOGIN_URL}">Đăng nhập để đặt hàng</a>`;
    }
  }

  function renderServerItem(item) {
    const id = Number(item.cart_item_id);
    const name = escape(item.product_name);
    const options = (item.options || [])
      .map((o) => `<li><span>${escape(o.option_label)}:</span> ${escape(o.value_label)}${o.surcharge ? ` (+${money(o.surcharge)})` : ""}</li>`)
      .join("");
    const combo = item.components?.length
      ? `<li><span>Thiết kế:</span> ${item.components.length} thành phần (photostrip và khung)</li>`
      : "";
    const note = item.personal_note
      ? `<p class="cart-item__note"><strong>Ghi chú:</strong> ${escape(item.personal_note)}</p>` : "";
    const warn = item.available ? "" : `<p class="cart-item__unavailable">${escape(item.unavailable_reason)}</p>`;
    let pendingPhotos = "";
    try {
      const rawPending = window.sessionStorage.getItem(`memoria:product-pending-uploads:${id}`);
      const pending = rawPending ? JSON.parse(rawPending) : null;
      if (pending && pending.cart_item_id === id
        && pending.product_id === Number(item.product_id)
        && Array.isArray(pending.groups)) {
        const count = pending.groups.reduce((sum, group) =>
          sum + (Array.isArray(group.file_ids) ? group.file_ids.filter(Number.isSafeInteger).length : 0), 0);
        pendingPhotos = `<p class="cart-item__note">Đã tải ${count} ảnh trong phiên này; thiết kế vẫn chờ hoàn thiện bố cục nên chưa thể thanh toán.</p>`;
      }
    } catch {
      pendingPhotos = "";
    }
    const image = item.image_path
      ? `<img class="cart-item__thumb" src="${escape(item.image_path)}" alt="${name}" width="76" height="95" loading="lazy" decoding="async">`
      : "";
    return `
      <li class="cart-item${item.available ? "" : " cart-item--unavailable"}" data-server-item-id="${id}">
        <div class="cart-item__info">
          <label><input type="checkbox" data-cart-select="${id}" aria-label="Chọn ${name}" ${state.selected?.has(id) ? 'checked' : ''} ${item.checkout_eligible ? '' : 'disabled'}></label>
          <a class="cart-item__thumb-link" href="product-detail.html?id=${Number(item.product_id)}" aria-label="Xem chi tiết ${name}">${image}</a>
          <div class="cart-item__meta">
            <h3 class="cart-item__name"><a href="product-detail.html?id=${Number(item.product_id)}">${name}</a></h3>
            <div class="cart-item__customization"><ul>${options}${combo}</ul>${note}${pendingPhotos}</div>
            ${warn}
            <p class="cart-item__status">${escape(item.status_label || '')}</p>
            ${item.status === 'processing' ? '' : `<button type="button" class="text-link" data-server-action="edit" data-server-item-id="${id}">${escape(item.status === 'unavailable' ? 'Đổi lựa chọn' : item.action || 'Thêm ảnh')}</button>`}
          </div>
        </div>
        <div class="cart-item__price"><span class="cart-item__mobile-label">Đơn giá:</span><span>${money(item.unit_price + item.surcharge_per_unit)}</span></div>
        <div class="cart-item__qty">
          <div class="qty-control" role="group" aria-label="Số lượng của ${name}">
            <button type="button" class="qty-btn" data-server-action="decrease" data-server-item-id="${id}" aria-label="Giảm số lượng ${name}" ${item.quantity <= 1 ? "disabled" : ""}>−</button>
            <input type="number" class="qty-input" data-server-item-id="${id}" value="${Number(item.quantity)}" min="1" step="1" inputmode="numeric" aria-label="Số lượng ${name}">
            <button type="button" class="qty-btn" data-server-action="increase" data-server-item-id="${id}" aria-label="Tăng số lượng ${name}">+</button>
          </div>
        </div>
        <div class="cart-item__subtotal"><span class="cart-item__mobile-label">Thành tiền:</span><span>${money(item.line_total)}</span></div>
        <div class="cart-item__remove"><button type="button" class="btn-remove" data-server-action="remove" data-server-item-id="${id}" aria-label="Xóa ${name} khỏi giỏ hàng">✕</button></div>
      </li>`;
  }

  function setHeaderCount(total) {
    const badge = document.getElementById("header-cart-count");
    if (!badge) return;
    badge.textContent = String(total);
    badge.hidden = total === 0;
    badge.parentElement?.setAttribute("aria-label", `Giỏ hàng (${total} sản phẩm)`);
  }

  function renderServerCart() {
    const cart = state.cart;
    const content = document.getElementById("cart-content");
    const empty = document.getElementById("cart-empty");
    const list = document.getElementById("cart-items-list");
    if (!content || !empty || !list || !cart) return;
    const eligibleIds = cart.items.filter(i => i.checkout_eligible).map(i => i.cart_item_id);
    state.selected = state.selected === null ? new Set(eligibleIds) : new Set([...state.selected].filter(id => eligibleIds.includes(id)));
    setHeaderCount(cart.total_quantity);
    if (!cart.items.length) {
      content.hidden = true;
      empty.hidden = false;
      list.replaceChildren();
      return;
    }
    empty.hidden = true;
    content.hidden = false;
    list.innerHTML = cart.items.map(renderServerItem).join("");
    const qty = document.getElementById("summary-total-qty");
    const total = document.getElementById("summary-total-price");
    const selected = cart.items.filter(i => state.selected.has(i.cart_item_id));
    if (qty) qty.textContent = String(selected.reduce((sum, i) => sum + i.quantity, 0));
    if (total) total.textContent = money(selected.reduce((sum, i) => sum + i.line_total, 0));
    const label = total?.previousElementSibling;
    if (label) label.textContent = "Tạm tính";
    renderCheckoutAction();
  }

  async function runAction(work) {
    if (state.busy) return;
    state.busy = true;
    document.getElementById("cart-content")?.setAttribute("aria-busy", "true");
    try {
      const result = await work();
      state.cart = result.cart;
      showNotice("");
      renderServerCart();
    } catch (error) {
      if (error.status === 401) {
        window.location.href = LOGIN_URL;
        return;
      }
      showNotice(escape(error.message), "error");
      renderServerCart();
    } finally {
      state.busy = false;
      document.getElementById("cart-content")?.removeAttribute("aria-busy");
    }
  }

  const updateQuantity = (id, quantity) => runAction(() =>
    callApi(`cart/items/${id}`, { method: "PATCH", body: JSON.stringify({ quantity }) }));
  const removeItem = (id) => runAction(() => callApi(`cart/items/${id}`, { method: "DELETE" }));

  function bindServerEvents() {
    const list = document.getElementById("cart-items-list");
    list?.addEventListener("click", (event) => {
      if (state.mode !== "server") return;
      const button = event.target.closest("button[data-server-action]");
      if (!button) return;
      const id = Number(button.dataset.serverItemId);
      const item = state.cart?.items.find((entry) => entry.cart_item_id === id);
      if (!item) return;
      const action = button.dataset.serverAction;
      if (action === "edit") {
        const productId = Number(item.product_id);
        const cartContext = `cart_item_id=${encodeURIComponent(id)}`;
        if ([1, 2, 3, 5].includes(productId) && Number.isSafeInteger(item.design_id)
          && Number.isSafeInteger(item.version_id)) {
          const params = new URLSearchParams({
            product_id: String(productId),
            designId: String(item.design_id),
            cart_item_id: String(id),
          });
          window.location.assign(`studio.html?${params.toString()}`);
        } else {
          window.location.assign(`product-detail.html?id=${productId}&${cartContext}`);
        }
      }
      else if (action === "increase") updateQuantity(id, item.quantity + 1);
      else if (action === "decrease" && item.quantity > 1) updateQuantity(id, item.quantity - 1);
      else if (action === "remove" && window.confirm(`Xóa "${item.product_name}" khỏi giỏ hàng?`)) removeItem(id);
    });
    list?.addEventListener("change", (event) => {
      if (state.mode !== "server") return;
      const choice = event.target.closest('input[data-cart-select]');
      if (choice) {
        const id = Number(choice.dataset.cartSelect);
        if (choice.checked && state.cart.items.some(i => i.cart_item_id === id && i.checkout_eligible)) state.selected.add(id);
        else state.selected.delete(id);
        persistSelection(); renderServerCart(); return;
      }
      const input = event.target.closest("input[data-server-item-id]");
      if (!input) return;
      const quantity = Number(input.value);
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        renderServerCart();
        return;
      }
      updateQuantity(Number(input.dataset.serverItemId), quantity);
    });
    // Nút "Xóa toàn bộ" ở chế độ tài khoản: hỏi xác nhận rồi xóa từng dòng qua API.
    document.getElementById("btn-clear-cart")?.addEventListener("click", (event) => {
      if (state.mode !== "server") return;
      event.stopImmediatePropagation();
      if (!state.cart?.items.length || !window.confirm("Xóa toàn bộ sản phẩm trong giỏ hàng?")) return;
      runAction(async () => {
        let last = { cart: state.cart };
        for (const item of state.cart.items) last = await callApi(`cart/items/${item.cart_item_id}`, { method: "DELETE" });
        return last;
      });
    }, true);
  }

  async function mergeBrowserCartIntoAccount(serverCart) {
    const guestItems = typeof window.getCart === "function" ? window.getCart() : [];
    if (!guestItems.length) return serverCart;
    const mergedIndexes = new Set();
    const skipped = [];
    let latestCart = serverCart;
    for (let offset = 0; offset < guestItems.length; offset += 50) {
      const batch = guestItems.slice(offset, offset + 50);
      const result = await callApi("cart/merge", {
        method: "POST",
        body: JSON.stringify({
          items: batch.map(item => ({
            product_id: Number(item.productId),
            quantity: Number(item.quantity),
            options: item.options || {},
            personal_note: item.personalNote || "",
          })),
        }),
      });
      (result.merged || []).forEach(item => mergedIndexes.add(offset + item.index));
      (result.skipped || []).forEach(item => skipped.push({
        ...item,
        index: offset + item.index,
      }));
      latestCart = result.cart || latestCart;
    }

    let localRemovalFailed = false;
    for (const index of [...mergedIndexes].sort((a, b) => b - a)) {
      const item = guestItems[index];
      if (item && typeof window.removeCartItem === "function"
        && !window.removeCartItem(item.cartItemId)) localRemovalFailed = true;
    }
    if (skipped.length || localRemovalFailed) {
      const details = skipped.map(item => {
        const guest = guestItems[item.index];
        return `<li>${escape(guest?.name || `Dòng ${item.index + 1}`)}: ${escape(item.message || item.code || "Chưa chuyển được")}</li>`;
      }).join("");
      showNotice(
        `Đã chuyển ${mergedIndexes.size}/${guestItems.length} dòng giỏ khách. ${localRemovalFailed ? "Có dòng đã chuyển nhưng chưa xóa được bản cục bộ." : ""}${details ? `<p>Các dòng chưa chuyển vẫn được giữ trên thiết bị:</p><ul>${details}</ul>` : ""}`,
        "error",
      );
    } else {
      showNotice(`Đã chuyển ${mergedIndexes.size} dòng giỏ trên trình duyệt vào giỏ tài khoản.`, "success");
    }
    return latestCart;
  }

  async function start() {
    if (!document.getElementById("cart-items-list") || typeof fetch !== "function") return;
    try {
      const serverCart = await callApi("cart");
      state.mode = "server";
      state.cart = await mergeBrowserCartIntoAccount(serverCart);
      ui.syncHeaderCartIcon = () => setHeaderCount(state.cart?.total_quantity || 0);
      renderServerCart();
    } catch (error) {
      if (error.status === 401) {
        state.mode = "guest";
        showNotice(`Bạn đang xem giỏ trên trình duyệt này. <a class="text-link" href="${LOGIN_URL}">Đăng nhập</a> để lưu giỏ theo tài khoản và đặt hàng.`);
        renderCheckoutAction();
      } else if (state.mode === "server") {
        state.cart = await callApi("cart").catch(() => state.cart);
        showNotice(`Không chuyển được toàn bộ giỏ trên trình duyệt: ${escape(error.message)}. Các dòng cục bộ vẫn được giữ.`, "error");
        renderServerCart();
      }
      // Lỗi mạng/không có backend: giữ nguyên giỏ trình duyệt như trước.
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindServerEvents();
    start().catch(() => {});
  });
  window.MemoriaServerCart = { state, start, render: renderServerCart };
})();
