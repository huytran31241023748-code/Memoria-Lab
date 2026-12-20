/* Memoria Lab – Quyên: giỏ hàng theo tài khoản trên trang cart.html (GĐ3, theo Figma 04_3 và QUY TẮC THIẾT KẾ mục 8).
 * - Đã đăng nhập: đọc giỏ từ server (GET /api/cart). Mỗi dòng có ô chọn, trạng thái hoàn thiện ảnh và nút theo Bảng 6;
 *   chỉ dòng "Đã hoàn thiện" (checkout_eligible) được chọn thanh toán; "Chọn tất cả" chỉ chọn các dòng này.
 *   Tạm tính ở khung tóm tắt chỉ tính các dòng được chọn; mã các dòng được chọn được lưu cho trang thanh toán.
 * - Ngay sau khi đăng nhập: chuyển giỏ trên trình duyệt (memoria_cart) vào giỏ tài khoản (POST /api/cart/merge),
 *   báo lại dòng không chuyển được, không âm thầm bỏ (QUY TẮC 8.3).
 * - Chưa đăng nhập (401): giữ giỏ trình duyệt hiện có (dòng chưa có ảnh) và nhắc đăng nhập để thanh toán.
 * - Không có backend (mở file tĩnh, kiểm thử DOM): không làm gì, giỏ cũ chạy như trước.
 */
(() => {
  "use strict";
  const ui = (window.MemoriaCartUI ||= {});
  const format = window.MemoriaFormat || {};
  const money = (value) => (format.formatMoney ? format.formatMoney(value) : `${value} đ`);
  const escape = (value) => (format.escapeHtml ? format.escapeHtml(value) : String(value ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const LOGIN_URL = "login.html?next=%2Fcart.html";
  const GUEST_KEY = "memoria_cart";
  // Ngưỡng miễn phí giao hàng đã chốt trong Doc (cả 3 vùng: 300.000đ tiền hàng sau voucher).
  // Ở giỏ chỉ để nhắc khách; phí chính thức do backend tính khi tạo đơn.
  const FREE_SHIP_THRESHOLD = 300000;
  const ESTIMATED_SHIPPING = 30000; // phí vận chuyển tạm tính hiển thị ở giỏ; phí thật tính ở bước Thanh toán
  const SELECTION_KEY = "memoria_checkout_selection";
  const FIXED_UPLOAD_PRODUCTS = new Set([4, 6, 7, 8]);
  const STUDIO_PRODUCTS = new Set([1, 2, 3, 5]); // cùng danh sách với js/product-detail/photo-upload.js
  const MAX_QTY = 99; // mỗi dòng giỏ tối đa 99, cùng giới hạn với server
  const MAX_QTY_TEXT = `Chỉ chọn tối đa ${MAX_QTY} sản phẩm`;
  const QTY_FIELD = "input.qty-input[data-server-item-id]:not([readonly])";
  const positiveInteger = /^[1-9][0-9]*$/;

  function showQuantityLimit(input) {
    const id = input.dataset.serverItemId;
    const over = Number(input.value) > MAX_QTY;
    const previous = state.qtyError;
    if (previous && (previous.id !== id || !over)) {
      const error = document.getElementById("cart-qty-error-" + previous.id);
      const field = error?.parentElement.querySelector(".qty-input");
      field?.removeAttribute("aria-invalid");
      field?.removeAttribute("aria-describedby");
      error?.remove();
      state.qtyError = null;
    }
    if (!over || state.qtyError) return;
    state.qtyError = { id, text: MAX_QTY_TEXT };
    const error = document.createElement("p");
    error.id = "cart-qty-error-" + id;
    error.className = "cart-row__qty-error";
    error.setAttribute("role", "alert");
    input.closest(".cart-row__qty").appendChild(error);
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
    error.textContent = MAX_QTY_TEXT;
  }
  // Mã giảm giá đã áp ở giỏ, chuyển sang trang thanh toán (checkout vẫn đổi/bỏ được, backend tính lại khi đặt).
  const VOUCHER_KEY = "memoria_checkout_voucher"; // trang thanh toán đọc khóa này (js/checkout/selection.js)
  // skipReasons: lý do server từ chối từng dòng giỏ trình duyệt khi chuyển vào tài khoản (theo mã dòng trên thiết bị).
  const state = { mode: "unknown", cart: null, busy: false, selected: new Set(), touched: false, pendingRemove: null, skipReasons: new Map() };
  // Ví mã giảm giá: danh sách mã, kết quả xem trước của từng mã cho đúng các dòng đang chọn, khung đang mở hay đóng.
  state.wallet = { vouchers: [], previews: new Map(), key: null, loaded: false, open: false };
  state.voucherTouched = false;
  state.voucherNotice = "";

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

  const summaryBox = () => document.querySelector(".cart-summary");
  const eligible = (item) => item.checkout_eligible === true && item.available !== false;

  // Thông báo ngay dưới tiêu đề (đăng nhập, chuyển giỏ, lỗi thao tác).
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
    notice.innerHTML = html
      ? `<span class="cart-notice__text">${html}</span><button type="button" class="cart-notice__close" aria-label="Đóng thông báo">✕</button>`
      : "";
    notice.querySelector(".cart-notice__close")?.addEventListener("click", () => { notice.hidden = true; });
    notice.hidden = !html;
  }

  // Thông báo nhanh góc màn hình (mẫu "Thông báo" trong Figma 04_3 Trạng thái).
  const SELECT_PRODUCT_HINT = "Vui lòng chọn sản phẩm Đã hoàn thiện để mua hàng";
  function toast(text, tone = "ok") {
    let box = document.getElementById("cart-toasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "cart-toasts";
      box.className = "cart-toasts";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    const item = document.createElement("div");
    item.className = `cart-toast cart-toast--${tone}`;
    item.setAttribute("role", tone === "error" ? "alert" : "status");
    if (text === SELECT_PRODUCT_HINT) item.classList.add("cart-toast--selection");
    item.textContent = text;
    box.appendChild(item);
    setTimeout(() => item.remove(), 3500);
  }

  // Khung chờ trong lúc đọc giỏ (server có thể mất vài giây để khởi động).
  function showSkeleton() {
    const heading = document.querySelector(".cart-heading");
    if (!heading || document.getElementById("cart-skeleton")) return;
    const row = '<div class="cart-skeleton__row"><span class="cart-skeleton__thumb"></span><span class="cart-skeleton__lines"><i></i><i></i><i></i></span></div>';
    heading.insertAdjacentHTML("afterend", `
      <div id="cart-skeleton" class="cart-skeleton">
        <p class="sr-only" role="status">Đang tải giỏ hàng…</p>
        <div class="cart-skeleton__list" aria-hidden="true">${row.repeat(3)}</div>
        <div class="cart-skeleton__summary" aria-hidden="true"><i></i><i></i><i></i><b></b></div>
      </div>`);
  }
  const hideSkeleton = () => document.getElementById("cart-skeleton")?.remove();

  // ---------- Chọn dòng thanh toán ----------
  // Mục 8.2: chỉ chọn dòng hợp lệ. Dòng còn thiếu vẫn nằm trong giỏ để khách bổ sung.
  function eligibleItems() {
    return (state.cart?.items || []).filter(eligible);
  }

  // Giữ các dòng khách đã bỏ chọn khi tải lại giỏ, tự chọn dòng mới đủ điều kiện.
  function syncSelection() {
    const ids = eligibleItems().map((item) => item.cart_item_id);
    const seen = state.seen || new Set();
    if (!state.touched) {
      state.selected = new Set(ids);
    } else {
      state.selected = new Set(ids.filter((id) => state.selected.has(id) || !seen.has(id)));
    }
    state.seen = new Set(ids);
  }
  function selectedItems() {
    return eligibleItems().filter((item) => state.selected.has(item.cart_item_id));
  }
  function canCheckout(items = selectedItems()) {
    return state.mode === "server" && items.length > 0;
  }
  function saveSelection() {
    try {
      const items = selectedItems();
      const ids = canCheckout(items) ? items.map((item) => item.cart_item_id) : [];
      sessionStorage.setItem(SELECTION_KEY, JSON.stringify(ids));
      return true;
    } catch {
      return false;
    }
  }

  // ---------- Hiển thị ----------
  // Mở đúng sản phẩm và đúng dòng giỏ để "Cập nhật vào giỏ" (QUY TẮC 8.4), theo điểm nối Kim Anh/Huy ghép ngày 11/12:
  // Dòng đã gắn thiết kế mở trực tiếp bộ chỉnh sửa.
  function actionHref(item) {
    const productId = Number(item.product_id);
    if (state.mode === "server" && !item.local && item.status === "unavailable") {
      return `product-detail.html?id=${productId}&cart_item_id=${encodeURIComponent(item.cart_item_id)}&edit_options=1`;
    }
    if (FIXED_UPLOAD_PRODUCTS.has(productId) && !item.local && item.available !== false
      && !["needs_options", "invalid", "unavailable"].includes(item.status)) {
      const params = new URLSearchParams({ product_id: String(productId), source: "upload", layout: "fixed" });
      params.set(state.mode === "guest" ? "guest_cart_item_id" : "cart_item_id", String(item.cart_item_id));
      return `studio.html?${params.toString()}`;
    }
    if (state.mode === "guest" || item.local) {
      const guestId = item.local ? item.local_id : item.cart_item_id;
      const edit = item.status === "needs_options" ? "&edit_options=1" : "";
      return `product-detail.html?id=${encodeURIComponent(productId)}&guest_cart_item_id=${encodeURIComponent(guestId)}${edit}`;
    }
    const id = Number(item.cart_item_id);
    // SP1/2/3/5 có Studio: "Thêm ảnh"/"Bổ sung ảnh" mở thẳng Studio của đúng mẫu và đúng dòng giỏ (Quyên chốt 14/12).
    // SP4/6/7/8 dùng màn upload cố định ở trên; dòng cần đổi lựa chọn vẫn về trang sản phẩm.
    if (STUDIO_PRODUCTS.has(productId) && !Number.isSafeInteger(item.design_id)) {
      // Trang sản phẩm khôi phục ảnh đã xác minh theo đúng ô; Studio chưa đọc kho ảnh tải dở.
      if (pendingPhotoNote(id, productId)) {
        return `product-detail.html?id=${productId}&cart_item_id=${encodeURIComponent(id)}`;
      }
      const params = new URLSearchParams({ product_id: String(productId), source: "cart", cart_item_id: String(id) });
      return `studio.html?${params.toString()}`;
    }
    if (Number.isSafeInteger(item.design_id) || item.components?.length) {
      const params = new URLSearchParams({ product_id: String(productId), source: "cart", cart_item_id: String(id) });
      return `studio.html?${params.toString()}`;
    }
    return `product-detail.html?id=${productId}&cart_item_id=${encodeURIComponent(id)}`;
  }

  // Ảnh khách đã tải ở trang sản phẩm trong phiên này nhưng thiết kế chưa hoàn thiện (điểm nối Kim Anh).
  function pendingPhotoNote(id, productId) {
    try {
      const raw = window.sessionStorage.getItem(`memoria:product-pending-uploads:${id}`);
      const pending = raw ? JSON.parse(raw) : null;
      if (!pending || pending.cart_item_id !== id || pending.product_id !== productId || !Array.isArray(pending.groups)) return "";
      const count = pending.groups.reduce((sum, group) =>
        sum + (Array.isArray(group.file_ids) ? group.file_ids.filter(Number.isSafeInteger).length : 0), 0);
      return count ? `<p class="cart-row__note">Đã tải ${count} ảnh, chưa hoàn thiện.</p>` : "";
    } catch {
      return "";
    }
  }

  // Màu nhãn: tối giản — xám cho trạng thái chờ, xanh khi đã hoàn thiện, đỏ khi không thể dùng tiếp.
  // Nhãn ngắn hiển thị trên giỏ (ý nghĩa giữ đúng Bảng 6; backend vẫn trả nhãn đầy đủ).
  const SHORT_LABEL = {
    no_photos: "Chưa có ảnh", missing_photos: "Thiếu ảnh", processing: "Đang xử lý ảnh", not_finalized: "Chưa hoàn thiện",
    invalid: "Cần kiểm tra lại", unavailable: "Không còn bán", ready: "Đã hoàn thiện",
    needs_options: "Cần chọn tùy chọn",
  };
  const SHORT_ACTION = { "Đổi lựa chọn hoặc Xóa": "Đổi lựa chọn" };

  // Một dòng giỏ theo kiểu bảng (desktop: Sản phẩm | Đơn giá | Số lượng | Số tiền | Thao tác; điện thoại: dạng thẻ).
  // Ảnh xem trước thiết kế (QUY TẮC 8.1): lấy link tạm từ API file của Yến; lỗi thì giữ ảnh sản phẩm.
  const previewUrls = new Map();
  function previewId(item) {
    if (state.mode !== "server") return null;
    const id = Number(item.preview_file_id || item.components?.[0]?.preview_file_id);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }
  async function loadPreviews() {
    const images = [...document.querySelectorAll("img[data-preview-file]")];
    await Promise.all(images.map(async (img) => {
      const id = Number(img.dataset.previewFile);
      try {
        if (!previewUrls.has(id)) previewUrls.set(id, callApi(`uploads/${id}`).then((data) => data?.url || null));
        const url = await previewUrls.get(id);
        if (!url) return;
        const fallback = img.getAttribute("src");
        img.addEventListener("error", () => { if (img.getAttribute("src") !== fallback) img.src = fallback; }, { once: true });
        img.src = url;
      } catch {
        previewUrls.delete(id);
      }
    }));
  }

  function renderServerItem(item) {
    const guest = state.mode === "guest" || item.local === true;
    const id = guest ? escape(item.cart_item_id) : Number(item.cart_item_id);
    const productId = Number(item.product_id);
    const printCopies = Number(item.quantity);
    const surcharge = Number(item.surcharge_per_unit ?? 0);
    const unitPrice = item.unit_price == null
      ? Math.round(Number(item.line_total) / Math.max(1, Number(item.quantity)))
      : Number(item.unit_price) + surcharge;
    const unitLabel = item.original_unit_price == null
      ? money(unitPrice)
      : `<del class="product-price-original">${money(Number(item.original_unit_price) + surcharge)}</del> <span class="product-price-sale">${money(unitPrice)}</span>`;
    const copyPrice = item.additional_copy_unit_price == null ? null : Number(item.additional_copy_unit_price) + surcharge;
    const copyPriceLabel = copyPrice === null ? unitLabel
      : `Bản đầu ${unitLabel}<small class="cart-row__copy-price">Bản thêm ${money(copyPrice)}/bản</small>`;
    const name = escape(item.product_name);
    const spec = (item.options || []).map((o) => escape(o.value_label)).join(" · ");
    const ok = eligible(item);
    // Khóa ô chọn khi dòng chưa đủ điều kiện, vẫn giữ nút bổ sung ảnh hoặc chỉnh sửa.
    // Chỉ ghi chữ khi dòng không thể tiếp tục bình thường (không còn bán, thiết kế cần kiểm tra lại).
    const blocked = item.available === false || item.status === "unavailable" || item.status === "invalid"
      || item.status === "needs_options" || item.status === "pending_sync";
    const statusLabel = item.unavailable_reason || (item.local && item.status_label) || SHORT_LABEL[item.status] || item.status_label || (ok ? "Đã hoàn thiện" : "Chưa thể thanh toán");
    // SP8: tóm tắt cả hai thành phần (QUY TẮC 8.1).
    const combo = Number(item.product_id) === 8 && !guest ? (() => {
      const has = new Set((item.components || []).map((c) => Number(c.component_no)));
      return [[1, "Photostrip 5×15"], [2, "Ảnh khung 10×15"]]
        .map(([no, label]) => `<span class="cart-row__part">${label}: ${has.has(no) ? "đã có thiết kế" : "chưa có ảnh"}</span>`).join("");
    })() : "";
    const note = item.personal_note ? `<p class="cart-row__note">${escape(item.personal_note)}</p>` : "";
    const image = item.image_path
      ? `<img class="cart-row__thumb" src="${escape(item.image_path)}" alt="${name}" width="80" height="80" loading="lazy" decoding="async"${previewId(item) ? ` data-preview-file="${previewId(item)}"` : ""}>`
      : '<span class="cart-row__thumb" aria-hidden="true"></span>';
    const href = actionHref(item);
    const editOptionsHref = item.has_product_options && item.available !== false && !item.local
      ? `product-detail.html?id=${productId}&${guest ? "guest_cart_item_id" : "cart_item_id"}=${encodeURIComponent(item.cart_item_id)}&edit_options=1`
      : "";
    const pending = guest ? "" : pendingPhotoNote(Number(item.cart_item_id), productId);
    const action = item.action
      ? `<a class="cart-row__action" href="${href}"${href.startsWith("studio.html?") ? ` data-cart-upload="${id}"` : ""}>${escape(SHORT_ACTION[item.action] || item.action)}</a>`
      : (item.status === "pending_sync"
        ? '<button type="button" class="cart-row__retry" data-retry-cart-merge>Thử chuyển vào giỏ lại</button>'
        : item.status === "processing"
        ? '<span class="cart-row__progress">Đang xử lý ảnh…</span> <button type="button" class="cart-row__retry" data-server-action="reload">Tải lại</button>'
        : "");
    const done = ok ? '<p class="cart-row__done">✓ Đã hoàn thiện</p>' : "";
    // Ô chọn của dòng chưa hoàn thiện vẫn khóa; nút trong suốt phủ lên ô để mở hộp thoại giải thích lý do.
    const check = `
          <input type="checkbox" data-select-item="${id}" ${ok ? "" : "disabled"} ${state.selected.has(item.cart_item_id) ? "checked" : ""} aria-label="Chọn ${name}">${ok ? "" : `
          <button type="button" class="cart-row__why" data-why="${id}" aria-label="Vì sao chưa chọn được ${name}"></button>`}`;
    return `
      <li class="cart-item cart-row${guest ? " cart-row--guest" : ""}${ok ? "" : " cart-row--blocked"}${item.available === false ? " cart-item--unavailable" : ""}" data-server-item-id="${id}">
        <div class="cart-row__check">${check}</div>
        <div class="cart-row__product">
          <a class="cart-row__media" href="product-detail.html?id=${productId}" aria-label="Xem chi tiết ${name}">${image}</a>
          <div class="cart-row__info">
            <div class="cart-row__details">
              <h3 class="cart-row__name"><a href="product-detail.html?id=${productId}">${name}</a></h3>
              ${spec ? `<p class="cart-row__spec">${spec}</p>` : ""}
              <p class="cart-row__unit-m">${copyPriceLabel}</p>
              ${blocked ? `<p class="cart-row__status" id="cart-status-${id}">${escape(statusLabel)}</p>` : `<span class="sr-only" id="cart-status-${id}">${escape(statusLabel)}</span>`}
              ${combo ? `<div class="cart-row__parts">${combo}</div>` : ""}${note}${pending}${done}
              ${action || editOptionsHref ? `<div class="cart-row__actions">${action}${editOptionsHref ? ` <a class="cart-row__action" href="${editOptionsHref}">Sửa tùy chọn</a>` : ""}</div>` : ""}
            </div>
            ${!blocked && printCopies > 1 ? `<p class="cart-row__copy-note">Dùng cùng một thiết kế cho ${printCopies} bản in.</p>` : ""}
          </div>
        </div>
        <div class="cart-row__unit"><span class="cart-row__label">Đơn giá</span>${copyPriceLabel}</div>
        <div class="cart-row__qty">
          <span class="cart-row__copy-label" aria-hidden="true">Số bản in</span>
          <div class="qty-control" role="group" aria-label="Số bản in của ${name}">
            <button type="button" class="qty-btn" data-server-action="decrease" data-server-item-id="${id}" aria-label="${item.quantity <= 1 ? `Bỏ ${name} khỏi giỏ hàng` : `Giảm số bản in ${name}`}" ${item.local ? "disabled" : ""}>−</button>
            <input type="text" class="qty-input" data-server-item-id="${id}" value="${printCopies}" inputmode="numeric" pattern="[1-9][0-9]*" autocomplete="off" aria-label="Số bản in ${name}"${item.local ? " readonly" : ""}${state.qtyError?.id === String(item.cart_item_id) ? ` aria-invalid="true" aria-describedby="cart-qty-error-${id}"` : ""}>
            <button type="button" class="qty-btn" data-server-action="increase" data-server-item-id="${id}" aria-label="Tăng số bản in ${name}" ${item.quantity >= MAX_QTY || item.local ? "disabled" : ""}>+</button>
          </div>
          ${state.qtyError?.id === String(item.cart_item_id) ? `<p class="cart-row__qty-error" id="cart-qty-error-${id}" role="alert">${escape(state.qtyError.text)}</p>` : ""}
        </div>
        <div class="cart-row__total">${money(item.line_total)}</div>
        <div class="cart-row__remove-cell">
          <button type="button" class="cart-row__remove" data-server-action="remove" data-server-item-id="${id}" aria-label="Xóa ${name} khỏi giỏ hàng">✕</button>
        </div>
      </li>`;
  }

  // Hàng tiêu đề cột (desktop). Ô "Chọn tất cả" nằm ở cột đầu; điện thoại dùng ô "Tất cả" ở thanh dưới.
  function renderSelectAll() {
    const panel = document.querySelector(".cart-items-panel");
    const oldHead = document.querySelector(".cart-list-head");
    if (oldHead) oldHead.hidden = true;
    if (!panel) return;
    let bar = document.getElementById("cart-select-all");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "cart-select-all";
      bar.className = "cart-table-head";
      panel.insertBefore(bar, panel.firstChild);
    }
    const total = eligibleItems().length;
    const all = total > 0 && state.selected.size === total;
    bar.innerHTML = `
      <div class="cart-row__check">
        <input id="cart-all-input" type="checkbox" data-select-all ${all ? "checked" : ""} ${total ? "" : "disabled"} aria-label="Chọn tất cả sản phẩm đủ điều kiện (${total})">
        ${total ? "" : '<button type="button" id="cart-all-why" class="cart-row__why" aria-label="Vì sao chưa chọn được tất cả"></button>'}
      </div>
      <label for="${total ? "cart-all-input" : "cart-all-why"}" class="cart-table-head__product">Chọn tất cả (${total})</label>
      <div class="cart-row__unit">Đơn giá</div>
      <div class="cart-row__qty">Số bản in</div>
      <div class="cart-row__total">Thành tiền</div>`;
    document.querySelectorAll("input[data-select-all]").forEach((input) => {
      input.checked = all;
      input.indeterminate = state.selected.size > 0 && !all;
    });
  }

  // Thanh "Mua thêm … để được miễn phí giao hàng".
  // Dải "Mua thêm … để được miễn phí giao hàng" phía trên danh sách (dưới dòng thông báo).
  function renderFreeShip(subtotal) {
    const content = document.getElementById("cart-content");
    if (!content) return;
    let strip = document.getElementById("cart-freeship");
    if (!strip) {
      strip = document.createElement("div");
      strip.id = "cart-freeship";
      strip.setAttribute("aria-live", "polite");
      content.parentElement.insertBefore(strip, content);
    }
    const missing = Math.max(0, FREE_SHIP_THRESHOLD - subtotal);
    const percent = Math.min(100, Math.round((subtotal / FREE_SHIP_THRESHOLD) * 100));
    const done = subtotal > 0 && missing === 0;
    const text = subtotal <= 0
      ? `Miễn phí giao hàng cho đơn từ ${money(FREE_SHIP_THRESHOLD)}`
      : done ? "Đơn hàng đủ điều kiện miễn phí giao hàng"
        : `Mua thêm <strong>${money(missing)}</strong> để được miễn phí giao hàng`;
    const compactText = subtotal <= 0
      ? `Miễn phí giao từ ${money(FREE_SHIP_THRESHOLD)}`
      : done ? "Đã được miễn phí giao hàng"
        : `Mua thêm <strong>${money(missing)}</strong> để miễn phí giao`;
    strip.className = `cart-freeship${done ? " is-done" : ""}`;
    strip.hidden = false;
    strip.innerHTML = `
      <p class="cart-freeship__text"><span>${text}</span><span class="cart-freeship__compact">${compactText}</span></p>
      <div class="cart-freeship__bar" role="progressbar" aria-label="Tiến độ miễn phí giao hàng" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`;
  }

  function renderSummary() {
    const box = summaryBox();
    if (!box) return;
    const guest = state.mode === "guest";
    const items = selectedItems();
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
    const disabled = !canCheckout(items);
    const mainHref = guest ? LOGIN_URL : "checkout.html";
    const goAttr = guest ? "" : " data-go-checkout";
    const mainText = "Mua hàng";
    const disabledAttr = disabled ? ' aria-disabled="true" aria-describedby="cart-checkout-reason"' : "";
    const reason = guest
      ? `<span class="cart-login-hint"><a class="text-link" href="${LOGIN_URL}">Đăng nhập</a> để <strong>mua hàng</strong> và áp dụng <strong>mã giảm giá</strong>.</span>`
      : '<span class="cart-selection-hint">Vui lòng chọn sản phẩm <span class="cart-row__done">✓ Đã hoàn thiện</span> để mua hàng</span>';
    const key = selectionKey(items);
    const voucher = state.voucher;
    const applied = voucher?.result?.valid && voucher.key === key ? voucher.result : null;
    const discount = applied ? applied.discount_total : 0;
    // Phí vận chuyển tạm tính chỉ để khách hình dung tổng; phí thật tính ở bước Thanh toán theo địa chỉ.
    const shipping = !items.length || subtotal - discount >= FREE_SHIP_THRESHOLD ? 0 : ESTIMATED_SHIPPING;
    box.innerHTML = `
      <h2 id="cart-summary-title" class="cart-summary__title">Tổng kết đơn hàng</h2>
      ${voucherHtml(guest, applied)}
      <dl class="cart-summary__list" aria-live="polite">
        <div class="cart-summary__row cart-summary__row--total"><dt>Tổng tiền sản phẩm</dt><dd id="summary-total-price">${money(subtotal)}</dd></div>
        ${applied ? `<div class="cart-summary__row cart-summary__row--discount"><dt>Giảm giá (${escape(applied.voucher_code)})</dt><dd>−${money(discount)}</dd></div>` : ""}
        <div class="cart-summary__row cart-summary__row--ship">
          <dt>Phí vận chuyển tạm tính
            <button type="button" class="cart-ship-tip" data-ship-tip aria-expanded="${state.shipTipOpen ? "true" : "false"}" aria-controls="cart-ship-tip" aria-label="Phí vận chuyển được tính thế nào?">?</button>
            <span class="cart-ship-tip__bubble" id="cart-ship-tip" role="note"${state.shipTipOpen ? "" : " hidden"}>Phí vận chuyển tạm tính là 30.000đ. Phí thực tế từ 20.000đ đến 40.000đ tùy khu vực và sẽ được cập nhật khi bạn nhập địa chỉ tại bước Thanh toán.</span>
          </dt>
          <dd>${!items.length ? "—" : shipping === 0 ? "Miễn phí" : money(shipping)}</dd>
        </div>
        <div class="cart-summary__row cart-summary__row--grand"><dt>Tạm tính</dt><dd>${money(subtotal - discount + shipping)}</dd></div>
      </dl>
      <a class="btn btn--primary cart-summary__checkout${disabled ? " is-disabled" : ""}" href="${mainHref}"${goAttr}${disabledAttr}>${mainText}</a>
      ${disabled ? `<p class="cart-summary__hint cart-summary__hint--warn" id="cart-checkout-reason">${reason}</p>` : ""}
      <a class="btn btn--secondary cart-summary__continue" href="products.html">Tiếp tục mua sắm</a>`;
    // Ngưỡng miễn phí tính trên tiền hàng sau voucher (Doc).
    renderFreeShip(subtotal - discount);
    renderMobileBar({ total: subtotal - discount + shipping, count: items.length, disabled, mainHref, goAttr });
    if (voucher && voucher.key !== key && !voucher.loading) scheduleVoucherCheck();
    if (state.wallet.loaded && state.wallet.key !== key) scheduleWalletRefresh();
  }

  // Thanh dưới cố định trên điện thoại: luôn thấy Tạm tính và nút Thanh toán.
  // Ẩn khi khung Tổng kết đang hiện trên màn hình để không lặp hai nút.
  let summaryWatcher = null;
  function renderMobileBar({ total, count, disabled, mainHref, goAttr }) {
    let bar = document.getElementById("cart-checkout-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "cart-checkout-bar";
      bar.className = "cart-checkout-bar";
      document.body.appendChild(bar);
    }
    const label = state.mode === "guest" ? "Đăng nhập để thanh toán" : count ? `Tạm tính (${count} sản phẩm)` : "Chưa chọn sản phẩm";
    bar.innerHTML = `
      <div class="cart-checkout-bar__total"><span>${label}</span><strong>${money(total)}</strong></div>
      <a class="btn btn--primary cart-checkout-bar__go${disabled ? " is-disabled" : ""}" href="${mainHref}"${goAttr}${disabled ? ' aria-disabled="true"' : ""}>Thanh toán</a>`;
    const content = document.getElementById("cart-content");
    bar.hidden = !content || content.hidden;
    if (!summaryWatcher && typeof IntersectionObserver === "function" && summaryBox()) {
      summaryWatcher = new IntersectionObserver(([entry]) => {
        document.getElementById("cart-checkout-bar")?.classList.toggle("is-tucked", entry.isIntersecting);
      });
      summaryWatcher.observe(summaryBox());
    }
  }

  // ---------- Mã giảm giá trong giỏ (QUY TẮC 8.5) ----------
  const selectionKey = (items) => items.map((item) => `${item.cart_item_id}:${item.line_total}`).join("|");
  let voucherDraft = "";
  // Câu báo lỗi dễ hiểu theo mã lỗi server trả về (server vẫn là nơi quyết định mã hợp lệ).
  const VOUCHER_MESSAGES = {
    VOUCHER_NOT_FOUND: "Mã không tồn tại. Kiểm tra lại từng ký tự của mã.",
    VOUCHER_INACTIVE: "Mã này đang tạm dừng, chưa dùng được.",
    VOUCHER_NOT_STARTED: "Mã chưa đến thời gian áp dụng.",
    VOUCHER_EXPIRED: "Mã đã hết hạn.",
    VOUCHER_LIMIT_REACHED: "Mã đã hết lượt sử dụng.",
    VOUCHER_ALREADY_USED: "Bạn đã dùng hết lượt của mã này.",
    VOUCHER_SCOPE_NOT_MET: "Mã chỉ áp dụng cho một số sản phẩm; các sản phẩm đang chọn không thuộc nhóm này.",
    VOUCHER_PROMOTION_EXCLUDED: "Mã chỉ áp dụng cho sản phẩm chưa được giảm giá.",
  };
  function voucherReason(result) {
    if (result.reason_code === "VOUCHER_MIN_ORDER_NOT_MET" && result.missing_amount) {
      return `Mua thêm ${money(result.missing_amount)} để dùng mã này.`;
    }
    return VOUCHER_MESSAGES[result.reason_code] || result.message;
  }
  // Kiểm tra cách gõ trước khi hỏi server: trống, quá dài, có ký tự không dùng trong mã.
  function voucherInputProblem(code) {
    if (!code) return "Vui lòng nhập mã giảm giá.";
    if (code.length > 64) return "Mã giảm giá tối đa 64 ký tự.";
    if (!/^[A-Z0-9_-]+$/.test(code)) return "Mã chỉ gồm chữ cái không dấu, chữ số, dấu - hoặc _ (không có khoảng trắng).";
    return "";
  }
  // Mã sai chỉ báo một câu chung; chưa đủ tiền thì nói còn thiếu bao nhiêu. Mã hết lượt / hết hạn hiện trong khung danh sách mã.
  function voucherHtml(guest, applied) {
    const voucher = state.voucher;
    let error = state.voucherNotice;
    if (!error && voucher?.error) error = voucher.error;
    else if (!error && voucher?.result && !voucher.result.valid) {
      error = voucher.result.reason_code === "VOUCHER_MIN_ORDER_NOT_MET" && voucher.result.missing_amount
        ? `Mua thêm ${money(voucher.result.missing_amount)} để dùng mã này.`
        : "Mã không tồn tại.";
    }
    return window.MemoriaVoucherView({
      id: "cart-voucher-input", guest, loading: voucher?.loading, error,
      code: applied?.voucher_code || voucher?.code || voucherDraft,
      discount: applied?.discount_total, escapeHtml: escape, formatMoney: money,
      wallet: walletOption(applied),
    });
  }
  function saveVoucher() {
    try {
      if (state.voucher?.result?.valid) sessionStorage.setItem(VOUCHER_KEY, state.voucher.result.voucher_code);
      else sessionStorage.removeItem(VOUCHER_KEY);
    } catch { /* bỏ qua */ }
  }
  function clearVoucher() {
    clearTimeout(voucherTimer);
    state.voucherTouched = true;
    state.voucher = null;
    state.voucherNotice = "";
    voucherDraft = "";
    saveVoucher();
    renderSummary();
  }

  async function checkVoucher(code) {
    voucherDraft = "";
    const items = selectedItems();
    const clean = String(code || "").trim().toUpperCase();
    state.voucherNotice = "";
    if (!clean) { state.voucher = null; state.voucherNotice = "Vui lòng nhập mã giảm giá."; saveVoucher(); renderSummary(); return; }
    const problem = voucherInputProblem(clean);
    if (problem) {
      state.voucher = { code: clean, key: selectionKey(items), error: problem };
      saveVoucher(); renderSummary();
      return;
    }
    if (!items.length) {
      state.voucher = { code: clean, key: selectionKey(items), error: "Chọn sản phẩm để áp dụng mã giảm giá." };
      saveVoucher(); renderSummary(); return;
    }
    const key = selectionKey(items);
    const pending = { code: clean, key, loading: true };
    state.voucher = pending;
    renderSummary();
    try {
      const result = await callApi("cart/voucher-preview", {
        method: "POST",
        body: JSON.stringify({ voucher_code: clean, cart_item_ids: items.map((item) => item.cart_item_id) }),
      });
      if (state.voucher !== pending) return;
      state.voucher = { code: clean, key, result };
    } catch (error) {
      if (state.voucher !== pending) return;
      state.voucher = { code: clean, key, error: error.message || "Chưa kiểm tra được mã, vui lòng thử lại." };
    }
    saveVoucher();
    renderSummary();
  }
  // Hiện lỗi ngay dưới ô mã khi khách bấm Áp dụng mà chưa nhập gì.
  function showVoucherError(text) {
    const form = document.querySelector(".cart-summary [data-voucher-form]");
    const input = form?.querySelector("input[name=code]");
    if (!form || !input) return;
    form.querySelector(".cart-voucher__error")?.remove();
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", "cart-voucher-error");
    form.insertAdjacentHTML("beforeend", `<p class="cart-voucher__error" id="cart-voucher-error" role="alert">${escape(text)}</p>`);
    input.focus({ preventScroll: true });
  }
  let voucherTimer = null;
  function scheduleVoucherCheck() {
    clearTimeout(voucherTimer);
    voucherTimer = setTimeout(() => { if (state.voucher) checkVoucher(state.voucher.code); }, 300);
  }

  // ---------- Ví mã giảm giá ----------
  const walletView = () => window.MemoriaVoucherWallet;
  const productName = (id) => ((window.products || []).find((product) => Number(product.id) === Number(id))?.name) || `Sản phẩm #${id}`;

  function walletOption(applied) {
    if (state.mode === "guest") return { open: false, panel: "" };
    const wallet = state.wallet;
    // Không có mã nào thì ẩn dòng "Mã giảm giá ⌄", chỉ còn ô nhập mã như cũ.
    if (state.mode !== "server" || !wallet.loaded || !wallet.vouchers.length || !walletView()) return null;
    const items = selectedItems();
    const best = walletView().pickBest(wallet.vouchers, wallet.previews);
    return {
      open: wallet.open,
      panel: walletView().renderPanel({ vouchers: wallet.vouchers, previews: wallet.previews, applied: applied?.voucher_code || (state.voucher?.loading ? state.voucher.code : ""),
        best, money, productName, hasSelection: items.length > 0 }),
    };
  }

  async function loadWallet() {
    if (state.mode !== "server" || !walletView()) return;
    try {
      const data = await callApi("vouchers/available");
      state.wallet.vouchers = Array.isArray(data?.vouchers) ? data.vouchers.filter((voucher) => voucher && typeof voucher.code === "string") : [];
    } catch {
      state.wallet.vouchers = [];
    }
    state.wallet.loaded = true;
    state.wallet.key = null;
    refreshWallet();
  }

  // Hỏi server số tiền giảm của từng mã đang dùng được cho các dòng đang chọn (mỗi lần lựa chọn thay đổi).
  let walletRun = 0;
  async function refreshWallet() {
    const wallet = state.wallet;
    if (state.mode !== "server" || !wallet.loaded) return;
    const items = selectedItems();
    const key = selectionKey(items);
    if (wallet.key === key) return;
    wallet.key = key;
    wallet.previews = new Map();
    const run = ++walletRun;
    renderSummary();
    const open = wallet.vouchers.filter((voucher) => voucher.state === "available");
    if (!items.length || !open.length) return;
    const ids = items.map((item) => item.cart_item_id);
    await Promise.all(open.map(async (voucher) => {
      try {
        const result = await callApi("cart/voucher-preview", {
          method: "POST", body: JSON.stringify({ voucher_code: voucher.code, cart_item_ids: ids }),
        });
        if (run === walletRun) wallet.previews.set(voucher.code, result);
      } catch {
        if (run === walletRun) wallet.previews.set(voucher.code, { valid: false });
      }
    }));
    if (run !== walletRun) return;
    // Khách chưa tự chọn mã: áp sẵn mã giảm nhiều nhất (khách đổi hoặc bỏ được ngay).
    const best = walletView().pickBest(wallet.vouchers, wallet.previews);
    if (best && !state.voucherTouched && !state.voucher) return checkVoucher(best);
    renderSummary();
  }
  let walletTimer = null;
  function scheduleWalletRefresh() {
    clearTimeout(walletTimer);
    walletTimer = setTimeout(refreshWallet, 300);
  }

  // ---------- Gợi ý mua kèm (QUY TẮC 8.5): dẫn sang trang sản phẩm để chọn lựa chọn và ảnh đúng quy tắc ----------
  function renderSuggestions() {
    const content = document.getElementById("cart-content");
    const all = Array.isArray(window.products) ? window.products : [];
    if (!content || !all.length) return;
    const inCart = new Set((state.cart?.items || []).map((item) => Number(item.product_id)));
    const picks = all.filter((product) => !inCart.has(Number(product.id))).slice(0, 4);
    let box = document.getElementById("cart-suggest");
    if (!picks.length || !state.cart?.items.length) { box?.setAttribute("hidden", ""); return; }
    if (!box) {
      box = document.createElement("section");
      box.id = "cart-suggest";
      box.className = "cart-suggest";
      box.setAttribute("aria-labelledby", "cart-suggest-title");
      content.insertAdjacentElement("afterend", box);
    }
    box.hidden = false;
    box.innerHTML = `
      <h2 id="cart-suggest-title" class="cart-suggest__title">Có thể bạn cũng thích</h2>
      <ul class="cart-suggest__list">${picks.map((product) => `
        <li class="cart-suggest__item" data-product-id="${Number(product.id)}">
          <button type="button" class="cart-suggest__zoom" data-quick-view="${Number(product.id)}" aria-label="Xem nhanh ${escape(product.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          </button>
          <a href="product-detail.html?id=${Number(product.id)}">
          <img src="${escape(product.image || "")}" alt="" width="160" height="160" loading="lazy" decoding="async">
          <span class="cart-suggest__name">${escape(product.name)}</span>
          <span class="cart-suggest__price">${money(product.price)}</span></a>
          <button type="button" class="cart-suggest__add" data-suggest-add="${Number(product.id)}">Thêm vào giỏ</button></li>`).join("")}
      </ul>`;
    watchSuggestions(box.querySelector(".cart-suggest__list"));
  }

  // Trên điện thoại gợi ý là dải vuốt ngang; thẻ đang nằm giữa màn hình được nhô lên.
  function watchSuggestions(list) {
    if (!list || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-active", entry.intersectionRatio >= 0.9);
    }, { root: list, threshold: [0.5, 0.9] });
    list.querySelectorAll(".cart-suggest__item").forEach((item) => observer.observe(item));
  }

  // Thêm từ gợi ý: sản phẩm có lựa chọn bắt buộc (chất liệu, phong bì…) tự chọn sẵn giá trị không thêm tiền
  // của từng nhóm (không có thì lấy giá trị đầu), để dòng chuyển được vào giỏ tài khoản (QUY TẮC 8.5).
  function defaultOptions(product) {
    const chosen = {};
    for (const option of Array.isArray(product.options) ? product.options : []) {
      const label = option.optionLabel;
      if (!label) continue;
      if (!(label in chosen) || (Number(option.surcharge) === 0 && Number(chosen[label].surcharge) !== 0)) chosen[label] = option;
    }
    return Object.fromEntries(Object.entries(chosen).map(([label, option]) => [label, option.label]));
  }

  // Dòng còn ở giỏ trình duyệt sau khi chuyển vào tài khoản (thường do thiếu lựa chọn). Hiện thành dòng bị chặn
  // "Cần chọn tùy chọn" với nút Đổi lựa chọn và Xóa, không giấu đi (Bảng 6, QUY TẮC 8.3).
  function localLeftovers() {
    if (state.mode !== "server") return [];
    return guestCart().items.map((item) => {
      const issue = state.skipReasons.get(String(item.cart_item_id));
      const product = guestCatalog?.get(Number(item.product_id))
        ?? (window.products || []).find(entry => Number(entry.id) === Number(item.product_id));
      const action = issue?.code === "CART_PRODUCT_INACTIVE" ? null
        : issue ? (issue.code === "CART_QUANTITY_TOO_LARGE" ? "Sửa số bản in"
          : product?.options?.length ? "Cập nhật tùy chọn" : "Cập nhật sản phẩm") : null;
      return {
        ...item, local: true, local_id: item.cart_item_id, cart_item_id: `local:${item.cart_item_id}`,
        status: issue ? "needs_options" : "pending_sync",
        status_label: issue?.message || "Chưa chuyển được sản phẩm từ giỏ trên thiết bị.",
        action, checkout_eligible: false,
      };
    });
  }
  const viewItems = () => [...(state.cart?.items || []), ...localLeftovers()];

  function setHeaderCount(total) {
    const badge = document.getElementById("header-cart-count");
    if (!badge) return;
    badge.textContent = String(total);
    badge.hidden = total === 0;
    badge.parentElement?.setAttribute("aria-label", `Giỏ hàng (${total} sản phẩm)`);
  }

  // Giỏ khách chưa đăng nhập: lấy từ giỏ trình duyệt (js/cart.js) rồi vẽ cùng một kiểu với giỏ tài khoản.
  // Dòng giỏ khách chưa có ảnh nên chưa chọn thanh toán được; nút "Thêm ảnh" dẫn tới đăng nhập (QUY TẮC 8.3).
  let guestCatalog = null;
  async function loadGuestCatalog() {
    try {
      const products = await window.MemoriaProductApi?.list();
      if (Array.isArray(products)) guestCatalog = new Map(products.map(product => [Number(product.id), product]));
    } catch { /* Vẫn giữ dòng giỏ trên thiết bị khi danh mục chưa tải được. */ }
  }
  function guestCart() {
    const summary = typeof window.getCartSummary === "function" ? window.getCartSummary() : { items: [] };
    const items = (summary.items || []).map((item) => ({
      cart_item_id: String(item.cartItemId),
      product_id: item.productId,
      product_name: item.name,
      image_path: item.image || null,
      options: Object.entries(item.options && typeof item.options === "object" ? item.options : {})
        .map(([label, value]) => ({ option_label: label, value_label: value })),
      personal_note: item.personalNote || "",
      quantity: Number(item.quantity) || 1,
      line_total: Number(item.subtotal) || 0,
      status: "no_photos",
      status_label: "Chưa có ảnh",
      action: "Thêm ảnh",
      checkout_eligible: false,
    }));
    for (const item of items) {
      const product = guestCatalog?.get(Number(item.product_id));
      if (!product) continue;
      const options = item.options.map(({ option_label, value_label }) => product.options?.find((option) =>
        option.optionLabel === option_label && option.label === value_label));
      if (options.some((option) => !option)) continue;
      item.unit_price = product.price;
      item.original_unit_price = product.originalPrice;
      item.has_product_options = product.options?.some(option =>
        product.options.some(other => other !== option && other.group === option.group));
      item.additional_copy_unit_price = product.additionalCopyUnitPrice;
      item.surcharge_per_unit = options.reduce((total, option) => total + option.surcharge, 0);
      item.line_total = window.MemoriaProductApi.printLineTotal(
        item.unit_price, item.additional_copy_unit_price, item.quantity, item.surcharge_per_unit,
      );
    }
    return { items, total_quantity: items.reduce((sum, item) => sum + item.quantity, 0) };
  }

  // Giỏ trống có hình minh họa, câu hướng dẫn và hai lối đi tiếp (chỉ thêm một lần).
  function enhanceEmpty(empty) {
    if (empty.dataset.enhanced) return;
    empty.dataset.enhanced = "1";
    const title = empty.querySelector(".cart-empty__title");
    title?.insertAdjacentHTML("beforebegin", `
      <button type="button" class="cart-empty__art" aria-label="Đóng nắp hộp quà" aria-expanded="true">
        <img src="images/product-christmas/empty-gift.png" alt="" width="1024" height="1536" decoding="async">
        <span class="cart-empty__lid" aria-hidden="true"></span>
      </button>`);
    const gift = empty.querySelector(".cart-empty__art");
    gift?.addEventListener("click", () => {
      const open = gift.getAttribute("aria-expanded") !== "true";
      gift.setAttribute("aria-expanded", String(open));
      gift.setAttribute("aria-label", open ? "Đóng nắp hộp quà" : "Mở nắp hộp quà");
    });
    title?.insertAdjacentHTML("afterend",
      '<p class="cart-empty__desc">Chọn sản phẩm, thêm ảnh hoặc chụp<br>bằng Photobooth để tạo quà kỷ&nbsp;niệm.</p>');
    const link = empty.querySelector("a.btn");
    if (link) {
      const actions = document.createElement("div");
      actions.className = "cart-empty__actions";
      link.replaceWith(actions);
      actions.append(link);
      actions.insertAdjacentHTML("beforeend", '<a class="btn btn--secondary" href="studio-select.html">Chụp ảnh sáng tạo</a>');
    }
  }

  function renderServerCart() {
    const cart = state.cart;
    const content = document.getElementById("cart-content");
    const empty = document.getElementById("cart-empty");
    const list = document.getElementById("cart-items-list");
    if (!content || !empty || !list || !cart) return;
    hideSkeleton();
    const items = viewItems();
    // Số trên icon giỏ = số dòng đang có trong giỏ (không theo số lượng, không theo dòng đã chọn).
    setHeaderCount(items.length);
    syncSelection();
    if (state.mode === "server") saveSelection();
    document.querySelector(".cart-page")?.setAttribute("data-cart-mode", state.mode);
    if (!items.length) {
      content.hidden = true;
      enhanceEmpty(empty);
      empty.hidden = false;
      list.replaceChildren();
      document.getElementById("cart-freeship")?.setAttribute("hidden", "");
      document.getElementById("cart-suggest")?.setAttribute("hidden", "");
      document.getElementById("cart-checkout-bar")?.setAttribute("hidden", "");
      return;
    }
    empty.hidden = true;
    content.hidden = false;
    list.innerHTML = items.map(renderServerItem).join("");
    loadPreviews();
    renderSuggestions();
    renderSelectAll();
    renderSummary();
    document.querySelector(".cart-list-footer")?.setAttribute("hidden", "");
  }

  // ---------- Thao tác ----------
  function showRemovalToast(text) {
    document.getElementById("cart-removal-toast")?.remove();
    const card = document.createElement("aside");
    card.id = "cart-removal-toast";
    card.setAttribute("aria-label", "Thông báo giỏ hàng");
    card.style.cssText = `
      position:fixed; z-index:60; right:16px; bottom:max(16px, env(safe-area-inset-bottom));
      width:min(370px, calc(100% - 32px)); display:grid; grid-template-columns:minmax(0, 1fr) auto;
      gap:10px; padding:16px 12px 16px 18px; border:1px solid var(--border);
      border-left:4px solid var(--accent); border-radius:14px; background:var(--surface);
      color:var(--text); box-shadow:0 8px 30px rgb(67 35 48 / 18%); text-align:left;`;
    card.innerHTML = `
      <div>
        <div role="status" aria-atomic="true">
          <strong style="font-size:16px;font-weight:600">Đã bỏ khỏi giỏ hàng</strong>
          <p style="margin:4px 0 0;color:var(--muted);font-size:14px;overflow-wrap:anywhere"></p>
        </div>
      </div>
      <button type="button" aria-label="Đóng thông báo" style="width:44px;height:44px;border:1px solid var(--border);border-radius:50%;background:var(--surface);color:var(--text);font-size:22px;cursor:pointer">×</button>`;
    card.querySelector("button").addEventListener("click", () => card.remove());
    document.body.appendChild(card);
    card.querySelector("p").textContent = text + ".";
    setTimeout(() => {
      if (!card.contains(document.activeElement) && !card.matches(":hover")) card.remove();
    }, 2000);
  }

  async function runAction(work, onSuccess) {
    if (state.busy) return;
    state.busy = true;
    document.getElementById("cart-content")?.setAttribute("aria-busy", "true");
    try {
      const result = await work();
      state.cart = result.cart;
      showNotice("");
      renderServerCart();
      onSuccess?.();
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
  const removeItem = (id, done) => runAction(() => callApi(`cart/items/${id}`, { method: "DELETE" }), () => showRemovalToast(done));

  // Thao tác trên giỏ khách: dùng lệnh giỏ trình duyệt sẵn có; sự kiện cartUpdated sẽ vẽ lại.
  function updateGuestQuantity(id, quantity) {
    if (typeof window.updateCartItemQuantity === "function") window.updateCartItemQuantity(id, quantity);
  }
  function removeGuestItem(id) {
    return window.removeCartItem?.(id);
  }
  const findItem = (rawId) => viewItems().find((entry) => String(entry.cart_item_id) === String(rawId));
  // Xóa một dòng: dòng còn ở giỏ trình duyệt thì xóa ở trình duyệt rồi vẽ lại; còn lại theo chế độ giỏ.
  // Báo nhanh "Đã bỏ … khỏi giỏ hàng" sau khi xóa xong.
  function removeAny(pending) {
    const done = pending.name ? `Đã bỏ ${pending.name} khỏi giỏ hàng` : "Đã bỏ sản phẩm khỏi giỏ hàng";
    if (pending.local || state.mode === "guest") {
      if (!removeGuestItem(pending.local || pending.id)) {
        toast("Chưa thể bỏ sản phẩm khỏi giỏ hàng. Vui lòng thử lại.", "error");
        return;
      }
      if (pending.local) renderServerCart();
      showRemovalToast(done);
    } else removeItem(pending.id, done);
  }

  // Hộp thoại xác nhận xóa (mẫu "Xác nhận xóa" của Figma). Trình duyệt không hỗ trợ <dialog> thì dùng confirm.
  function confirmRemove(item) {
    if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) {
      if (window.confirm("Bạn chắc chắn muốn bỏ sản phẩm này?")) {
        removeAny({ id: item.cart_item_id, local: item.local ? item.local_id : null, name: item.product_name });
      }
      return;
    }
    let dialog = document.getElementById("cart-remove-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "cart-remove-dialog";
      dialog.className = "cart-dialog";
      dialog.setAttribute("aria-labelledby", "cart-remove-title");
      // Nút ✕ ở góc có tác dụng như "Không"; bấm ra ngoài hộp thoại cũng đóng và giữ sản phẩm.
      dialog.innerHTML = `
        <form method="dialog" class="cart-dialog__body">
          <button type="submit" value="keep" class="cart-dialog__close" aria-label="Đóng, giữ sản phẩm">✕</button>
          <h2 id="cart-remove-title">Bạn chắc chắn muốn bỏ sản phẩm này?</h2>
          <div class="cart-dialog__product">
            <img data-remove-image alt="" width="64" height="64" hidden>
            <p data-remove-text></p>
          </div>
          <div class="cart-dialog__actions">
            <button type="submit" value="keep" class="btn btn--secondary">Không</button>
            <button type="submit" value="remove" class="btn btn--primary">Đồng ý</button>
          </div>
        </form>`;
      document.body.appendChild(dialog);
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close("keep");
      });
      dialog.addEventListener("close", () => {
        const pending = state.pendingRemove;
        state.pendingRemove = null;
        if (dialog.returnValue === "remove" && pending) removeAny(pending);
        pending?.opener?.focus();
      });
    }
    state.pendingRemove = { id: item.cart_item_id, local: item.local ? item.local_id : null, name: item.product_name, opener: document.activeElement };
    dialog.querySelector("[data-remove-text]").textContent = item.product_name;
    // Lấy ảnh của đúng dòng đang bỏ để khách nhận ra sản phẩm.
    const row = [...document.querySelectorAll("li[data-server-item-id]")]
      .find((entry) => entry.dataset.serverItemId === String(item.cart_item_id));
    const thumb = row?.querySelector("img.cart-row__thumb");
    const src = thumb?.currentSrc || thumb?.getAttribute("src") || item.image_path || "";
    const image = dialog.querySelector("[data-remove-image]");
    image.hidden = !src;
    if (src) image.src = src; else image.removeAttribute("src");
    dialog.returnValue = "";
    dialog.showModal();
  }

  // Lý do và việc cần làm theo đúng tình trạng của dòng giỏ.
  function blockedReason(item) {
    const href = actionHref(item);
    const action = item.action ? (SHORT_ACTION[item.action] || item.action) : "";
    if (state.mode === "guest") {
      return { title: "Đăng nhập để thanh toán", text: "Giỏ hàng khi chưa đăng nhập chỉ lưu sản phẩm. Hãy đăng nhập để thêm ảnh, hoàn thiện thiết kế và thanh toán.",
        link: { href: LOGIN_URL, label: "Đăng nhập" } };
    }
    if (item.available === false || item.status === "unavailable") {
      return { title: "Sản phẩm không còn bán", text: item.unavailable_reason || "Sản phẩm này đã ngừng bán nên không thể thanh toán. Bạn có thể bỏ sản phẩm khỏi giỏ.",
        remove: true };
    }
    if (item.local) {
      return item.status === "pending_sync"
        ? { title: "Sản phẩm chưa vào giỏ tài khoản", text: "Sản phẩm này vẫn nằm trên thiết bị, chưa chuyển được vào giỏ tài khoản. Hãy thử chuyển lại.", retryMerge: true }
        : { title: "Cần cập nhật sản phẩm", text: item.status_label || "Hãy chọn đủ tùy chọn cho sản phẩm rồi thêm lại vào giỏ.",
          link: action ? { href, label: action } : null, remove: !action };
    }
    const byStatus = {
      needs_options: ["Cần chọn tùy chọn", "Sản phẩm còn thiếu lựa chọn (ví dụ chất liệu). Chọn đủ tùy chọn để hoàn thiện sản phẩm.", "Chọn tùy chọn"],
      no_photos: ["Sản phẩm chưa có ảnh", "Thêm ảnh của bạn để hoàn thiện thiết kế. Sản phẩm đã hoàn thiện mới chọn thanh toán được.", "Thêm ảnh"],
      missing_photos: ["Thiết kế còn thiếu ảnh", "Một vài ô ảnh trong thiết kế còn trống. Bổ sung đủ ảnh để hoàn thiện sản phẩm.", "Bổ sung ảnh"],
      not_finalized: ["Thiết kế chưa hoàn thiện", "Hãy mở thiết kế của bạn, kiểm tra lại ảnh và nội dung rồi bấm hoàn tất để chọn thanh toán.", "Hoàn thiện thiết kế"],
      invalid: ["Thiết kế cần kiểm tra lại", "Một số ảnh trong thiết kế không còn hợp lệ. Mở thiết kế để thay ảnh.", "Kiểm tra thiết kế"],
      processing: ["Ảnh đang được xử lý", "Ảnh của bạn đang được xử lý, thường chỉ mất vài giây. Bấm Tải lại để cập nhật.", ""],
    };
    const [title, text, label] = byStatus[item.status] || ["Sản phẩm chưa hoàn thiện", item.status_label || "Hoàn thiện sản phẩm để chọn thanh toán.", action];
    if (item.status === "processing") return { title, text, reload: true };
    return { title, text, link: action || label ? { href, label: action || label } : null };
  }

  // Đọc lý do chặn từ dòng hoặc nhóm được chọn để hướng khách tới bước hoàn thiện phù hợp, kể cả khi chưa có một dòng chỉ định.
  function explainBlocked(item = null) {
    const reason = item ? blockedReason(item) : {
      title: "Vui lòng hoàn thiện sản phẩm để thêm vào giỏ hàng."
    };
    let dialog = document.getElementById("cart-why-dialog");
    if (!dialog || typeof dialog.showModal !== "function") {
      if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) {
        toast(reason.text ? `${reason.title}. ${reason.text}` : reason.title, "error");
        return;
      }
      dialog = document.createElement("dialog");
      dialog.id = "cart-why-dialog";
      dialog.className = "cart-dialog cart-dialog--why";
      dialog.setAttribute("aria-labelledby", "cart-why-title");
      document.body.appendChild(dialog);
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
        const remove = event.target.closest?.("[data-why-remove]");
        const reload = event.target.closest?.("[data-why-reload]");
        const retry = event.target.closest?.("[data-why-retry]");
        const target = state.whyItem;
        if (remove && target) { dialog.close(); confirmRemove(target); }
        if (reload) { dialog.close(); runAction(async () => ({ cart: await callApi("cart") })); }
        if (retry) { dialog.close(); mergeGuestCart().finally(renderServerCart); }
      });
      dialog.addEventListener("close", () => { state.whyOpener?.focus?.(); });
    }
    dialog.classList.toggle("cart-dialog--select-all", !item);
    state.whyItem = item;
    state.whyOpener = document.activeElement;
    const primary = reason.link
      ? `<a class="btn btn--primary" href="${reason.link.href}">${escape(reason.link.label)}</a>`
      : reason.remove ? '<button type="button" class="btn btn--primary" data-why-remove>Bỏ khỏi giỏ</button>'
        : reason.reload ? '<button type="button" class="btn btn--primary" data-why-reload>Tải lại</button>'
          : reason.retryMerge ? '<button type="button" class="btn btn--primary" data-why-retry>Thử chuyển lại</button>' : "";
    dialog.innerHTML = `
      <form method="dialog" class="cart-dialog__body">
        <button type="submit" class="cart-dialog__close" aria-label="Đóng">✕</button>
        ${item ? `<p class="cart-dialog__eyebrow">${escape(item.product_name)}</p>` : ""}
        <h2 id="cart-why-title">${escape(reason.title)}</h2>
        ${reason.text ? `<p>${escape(reason.text)}</p>` : ""}
        <div class="cart-dialog__actions">
          <button type="submit" class="btn btn--secondary">Đóng</button>${primary}
        </div>
      </form>`;
    dialog.showModal();
  }

  function bindServerEvents() {
    document.addEventListener("click", async event => {
      const button = event.target.closest?.("[data-retry-cart-merge]");
      if (!button || button.disabled) return;
      button.disabled = true;
      try { await mergeGuestCart(); }
      finally { renderServerCart(); }
    });
    document.addEventListener("click", (event) => {
      const link = event.target.closest?.("[data-cart-upload]");
      if (!link) return;
      const item = findItem(link.dataset.cartUpload);
      if (!item) { event.preventDefault(); return; }
      try {
        sessionStorage.setItem("memoria:customization-entry", JSON.stringify({
          product_id: Number(item.product_id), quantity: item.quantity,
          options: Object.fromEntries((item.options || []).map(option => [option.option_label, option.value_label])),
          personal_note: item.personal_note || "",
          cart_item_id: state.mode === "server" ? String(item.cart_item_id) : null,
          guest_cart_item_id: state.mode === "guest" ? String(item.cart_item_id) : null,
          source: "cart",
        }));
        sessionStorage.setItem("memoria_studio_preview_quantity", String(item.quantity));
      } catch {
        event.preventDefault();
        toast("Không thể giữ thông tin dòng giỏ. Vui lòng cho phép lưu trữ trình duyệt rồi thử lại.", "error");
      }
    });
    // Nút phóng to ở góc ảnh gợi ý: mở popup xem nhanh (chọn lựa chọn, số lượng, thêm giỏ hoặc sang Studio).
    document.addEventListener("click", (event) => {
      const button = event.target.closest?.("[data-quick-view]");
      if (!button) return;
      const product = (window.products || []).find((p) => String(p.id) === button.dataset.quickView);
      if (!product) return;
      window.MemoriaQuickView?.open(product, {
        onAdded: async () => { if (state.mode === "server") await refreshFromServer(); },
      });
    });
    // Dấu ? cạnh "Phí vận chuyển tạm tính": bấm để hiện / ẩn giải thích; bấm chỗ khác hoặc Esc để ẩn.
    document.addEventListener("click", (event) => {
      const tip = event.target.closest?.("[data-ship-tip]");
      if (!tip && !state.shipTipOpen) return;
      if (!tip && event.target.closest?.("#cart-ship-tip")) return;
      state.shipTipOpen = tip ? !state.shipTipOpen : false;
      const bubble = document.getElementById("cart-ship-tip");
      if (bubble) bubble.hidden = !state.shipTipOpen;
      document.querySelector("[data-ship-tip]")?.setAttribute("aria-expanded", String(state.shipTipOpen));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !state.shipTipOpen) return;
      state.shipTipOpen = false;
      document.getElementById("cart-ship-tip")?.setAttribute("hidden", "");
      document.querySelector("[data-ship-tip]")?.setAttribute("aria-expanded", "false");
    });
    // Nút "Thêm vào giỏ" ở phần gợi ý mua kèm.
    document.addEventListener("click", async (event) => {
      const button = event.target.closest?.("[data-suggest-add]");
      if (!button) return;
      const product = (window.products || []).find((p) => String(p.id) === button.dataset.suggestAdd);
      if (!product || typeof window.addToCartWithFeedback !== "function") return;
      const ok = await window.addToCartWithFeedback(product, 1, button, { options: defaultOptions(product) });
      if (ok && state.mode === "server") await refreshFromServer();
    });
    const list = document.getElementById("cart-items-list");
    document.addEventListener("input", (event) => {
      if (event.target.id !== "cart-voucher-input" || state.mode !== "server") return;
      voucherDraft = event.target.value;
      if (state.voucherNotice) { state.voucherNotice = ""; window.MemoriaVoucherView.refreshWhileEditing(event.target, renderSummary); }
      if (!state.voucher) return;
      clearTimeout(voucherTimer);
      state.voucher = null;
      saveVoucher();
      window.MemoriaVoucherView.refreshWhileEditing(event.target, renderSummary);
    });
    // Mã giảm giá: form và nút bỏ mã được vẽ lại trong khung Tổng kết nên bắt sự kiện ở document.
    // Ví mã: bấm dòng "Mã giảm giá" để sổ ra / thu lại; chọn một mã thì áp dụng ngay; "Bỏ chọn mã" để không dùng mã.
    document.addEventListener("click", (event) => {
      if (state.mode !== "server") return;
      if (event.target.closest?.("[data-wallet-toggle]")) {
        state.wallet.open = !state.wallet.open;
        renderSummary();
        document.querySelector("[data-wallet-toggle]")?.focus({ preventScroll: true });
      }
      if (event.target.closest?.("[data-wallet-clear], [data-voucher-remove]")) clearVoucher();
    });
    document.addEventListener("change", (event) => {
      const choice = event.target.closest?.("input[data-wallet-choice]");
      if (!choice || state.mode !== "server") return;
      if (!choice.checked) return clearVoucher();
      state.voucherTouched = true;
      checkVoucher(choice.value);
    });
    document.addEventListener("submit", (event) => {
      const form = event.target.closest?.("[data-voucher-form]");
      if (!form || state.mode !== "server") return;
      event.preventDefault();
      state.voucherTouched = true;
      checkVoucher(form.querySelector("input[name=code]")?.value);
    });
    // Lấy lại ngữ cảnh dòng tại lúc bấm vì danh sách có thể đã đổi sau khi tải hoặc sửa giỏ.
    list?.addEventListener("click", (event) => {
      const why = event.target.closest?.("button[data-why]");
      if (why) {
        const item = findItem(why.dataset.why);
        if (item) explainBlocked(item);
        return;
      }
      if (state.mode !== "server" && state.mode !== "guest") return;
      const button = event.target.closest("button[data-server-action]");
      if (!button) return;
      const item = findItem(button.dataset.serverItemId);
      if (!item) return;
      const id = item.cart_item_id;
      const change = state.mode === "guest" ? updateGuestQuantity : updateQuantity;
      const action = button.dataset.serverAction;
      if (action === "remove" || (!item.local && action === "decrease" && item.quantity <= 1)) {
        return confirmRemove(item);
      }
      if (item.local) return;
      if (action === "increase" && item.quantity >= MAX_QTY) return;
      if (action === "reload") {
        runAction(async () => ({ cart: await callApi("cart") }));
        return;
      }
      state.qtyError = null;
      if (action === "increase") change(id, item.quantity + 1);
      else if (action === "decrease" && item.quantity > 1) change(id, item.quantity - 1);
    });
    // Bàn phím số chỉ là gợi ý cho thiết bị. Kiểm tra cả nhập, dán và tự điền.
    list?.addEventListener("beforeinput", (event) => {
      const input = event.target;
      if (!input.matches(QTY_FIELD) || !event.inputType.startsWith("insert")) return;
      const data = event.data ?? event.dataTransfer?.getData("text/plain");
      if (data == null) return;
      const next = input.value.slice(0, input.selectionStart) + data + input.value.slice(input.selectionEnd);
      if (!positiveInteger.test(next)) event.preventDefault();
    });
    list?.addEventListener("input", (event) => {
      const input = event.target;
      if (!input.matches(QTY_FIELD)) return;
      if (/[^0-9]/.test(input.value)) input.value = input.dataset.lastQty ?? input.defaultValue;
      input.value = input.value.replace(/^0+/, "");
      input.dataset.lastQty = input.value;
      showQuantityLimit(input);
    });
    list?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target.matches(QTY_FIELD)) {
        event.preventDefault();
        event.target.blur();
      }
    });
    // Chuyển tiếp thao tác theo dòng đang hiển thị, rồi tải lại dữ liệu nếu giao diện cần đồng bộ với phản hồi máy chủ.
    list?.addEventListener("change", (event) => {
      const select = event.target.closest("input[data-select-item]");
      if (select && (state.mode === "server" || state.mode === "guest")) {
        const item = findItem(select.dataset.selectItem);
        if (!item || !eligible(item)) {
          select.checked = false;
          return;
        }
        state.touched = true;
        if (select.checked) state.selected.add(item.cart_item_id);
        else state.selected.delete(item.cart_item_id);
        renderSelectAll();
        renderSummary();
        if (state.mode === "server") saveSelection();
        return;
      }
      const input = event.target.closest(QTY_FIELD);
      const item = input && findItem(input.dataset.serverItemId);
      if (!item || item.local) return;
      if (!positiveInteger.test(input.value)) {
        input.value = input.defaultValue;
        delete input.dataset.lastQty;
        showQuantityLimit(input);
        return;
      }
      const quantity = Number(input.value);
      showQuantityLimit(input);
      if (quantity > MAX_QTY) {
        renderServerCart();
        return;
      }
      if (state.mode === "guest") updateGuestQuantity(item.cart_item_id, quantity);
      else if (state.mode === "server") updateQuantity(Number(input.dataset.serverItemId), quantity);
    });
    document.addEventListener("click", (event) => {
      if (event.target.closest("#cart-all-why")) explainBlocked();
    });
    document.addEventListener("change", (event) => {
      if ((state.mode !== "server" && state.mode !== "guest") || !event.target.matches("input[data-select-all]")) return;
      state.touched = true;
      state.selected = event.target.checked
        ? new Set(eligibleItems().map((item) => item.cart_item_id))
        : new Set();
      renderServerCart();
    });
    // Nút thanh toán: lưu đúng các dòng được chọn cho trang thanh toán; chưa chọn dòng nào thì báo lý do.
    document.addEventListener("click", (event) => {
      const go = event.target.closest("[data-go-checkout]");
      if (!go || state.mode !== "server") return;
      if (!canCheckout()) {
        event.preventDefault();
        toast(SELECT_PRODUCT_HINT, "error");
        return;
      }
      if (!saveSelection()) {
        event.preventDefault();
        toast("Không lưu được lựa chọn. Vui lòng cho phép lưu trữ rồi thử lại.", "error");
      }
    });
  }

  // ---------- Chuyển giỏ trình duyệt vào tài khoản ----------
  function readGuestCart() {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      const items = raw ? JSON.parse(raw) : [];
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  }

  // Sau đăng nhập: chuyển giỏ trình duyệt vào giỏ tài khoản theo đợt 50 dòng.
  // Chỉ xóa khỏi trình duyệt những dòng đã chuyển được; dòng bị từ chối vẫn giữ trên thiết bị (QUY TẮC 8.3).
  // Một lần chuyển giỏ tại một thời điểm: hai lần chạy chồng nhau có thể cộng trùng số lượng.
  let merging = null;
  function mergeGuestCart() {
    merging ||= mergeGuestCartOnce().finally(() => { merging = null; });
    return merging;
  }
  async function mergeGuestCartOnce() {
    const guest = typeof window.getCart === "function" ? window.getCart() : readGuestCart();
    if (!guest.length) return;
    const mergedIndexes = new Set();
    const skipped = [];
    try {
      for (let offset = 0; offset < guest.length; offset += 50) {
        const batch = guest.slice(offset, offset + 50);
        const result = await callApi("cart/merge", {
          method: "POST",
          body: JSON.stringify({
            items: batch.map((item) => ({
              product_id: Number(item.productId),
              quantity: Number(item.quantity) || 1,
              options: item.options && typeof item.options === "object" ? item.options : {},
              personal_note: typeof item.personalNote === "string" ? item.personalNote : "",
            })),
          }),
        });
        (result.merged || []).forEach((row) => mergedIndexes.add(offset + row.index));
        (result.skipped || []).forEach((row) => {
          skipped.push({ ...row, index: offset + row.index });
          const local = guest[offset + row.index];
          if (local?.cartItemId != null) state.skipReasons.set(String(local.cartItemId), row);
        });
        if (result.cart) state.cart = result.cart;
      }
    } catch (error) {
      if (error.status !== 401) showNotice(`Chưa chuyển được giỏ trên trình duyệt vào tài khoản: ${escape(error.message)}. Các sản phẩm vẫn được giữ trên thiết bị.`, "error");
      return;
    } finally {
      for (const index of [...mergedIndexes].sort((x, y) => y - x)) {
        const item = guest[index];
        if (item && typeof window.removeCartItem === "function") window.removeCartItem(item.cartItemId);
      }
    }
    // Chuyển được hết: không báo (khách thấy ngay trong giỏ). Có dòng chưa chuyển được: một câu ngắn (QUY TẮC 8.3).
    // Dòng thiếu lựa chọn đã hiện ngay trong giỏ (nhãn "Cần chọn tùy chọn"), không cần thêm dòng thông báo vàng.
    const optionOnly = skipped.every((row) => /chọn/i.test(row.message || ""));
    if (skipped.length && !optionOnly) {
      showNotice(`${skipped.length} sản phẩm chưa chuyển được vào giỏ: ${escape(skipped[0].message || "")}`, "warn");
    } else showNotice("");
  }

  // Đọc lại giỏ tài khoản (và chuyển dòng giỏ trình duyệt mới thêm ở tab khác) rồi vẽ lại.
  // Gom các lần gọi dồn dập (nhiều sự kiện cùng lúc) thành một lần.
  let refreshing = null;
  function refreshFromServer() {
    if (state.mode !== "server") return refreshing;
    refreshing ||= (async () => {
      try {
        state.cart = await callApi("cart");
        await mergeGuestCart();
      } catch (error) {
        if (error.status === 401) { window.location.href = LOGIN_URL; return; }
      } finally {
        refreshing = null;
      }
      renderServerCart();
    })();
    return refreshing;
  }

  // Khôi phục các dòng khách đã chọn khi quay lại giỏ (ví dụ bấm Back từ trang thanh toán), không tự chọn lại tất cả.
  function restoreSelection() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SELECTION_KEY) || "null");
      if (!Array.isArray(saved)) return;
      const ids = eligibleItems().map((item) => item.cart_item_id);
      state.selected = new Set(ids.filter((id) => saved.map(String).includes(String(id))));
      state.seen = new Set(ids);
      state.touched = true;
    } catch { /* không đọc được thì giữ mặc định chọn tất cả */ }
  }

  async function start() {
    if (!document.getElementById("cart-items-list") || typeof fetch !== "function") return;
    showSkeleton();
    try {
      state.cart = await callApi("cart");
      state.mode = "server";
      ui.syncHeaderCartIcon = () => setHeaderCount(viewItems().length);
      // Giỏ đổi ở tab khác (thêm sản phẩm, sửa giỏ): không vẽ bằng bộ hiển thị giỏ trình duyệt cũ mà đọc lại giỏ tài khoản.
      ui.renderCartPage = () => renderServerCart();
      ui.onExternalCartChange = () => { refreshFromServer(); };
      restoreSelection();
      await mergeGuestCart();
      if (localLeftovers().length) await loadGuestCatalog();
      renderServerCart();
      loadWallet();
    } catch (error) {
      if (error.status === 401) {
        state.mode = "guest";
        await loadGuestCatalog();
        state.cart = guestCart();
        // Tab khác đổi giỏ trình duyệt: vẽ lại theo kiểu mới, không dùng bộ hiển thị cũ.
        ui.renderCartPage = ui.onExternalCartChange = () => { state.cart = guestCart(); renderServerCart(); };
        renderServerCart();
        return;
      }
      hideSkeleton();
      document.querySelector(".cart-page")?.setAttribute("data-cart-mode", "local");
      // Lỗi mạng/không có backend: giữ nguyên giỏ trình duyệt như trước.
    }
  }

  // Quay lại tab giỏ: đọc lại giỏ tài khoản để khớp với thay đổi ở tab khác trước khi khách bấm Thanh toán.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshFromServer();
  });
  // Giỏ khách đổi (thêm/xóa/đổi số lượng): vẽ lại theo kiểu mới sau bộ hiển thị cũ.
  window.addEventListener("cartUpdated", () => {
    if (state.mode !== "guest") return;
    state.cart = guestCart();
    renderServerCart();
  });

  document.addEventListener("DOMContentLoaded", () => {
    bindServerEvents();
    start().catch(() => {});
  });
  window.MemoriaServerCart = { state, start, render: renderServerCart };
})();
