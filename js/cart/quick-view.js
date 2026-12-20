/* Xem nhanh sản phẩm (popup thu gọn của trang chi tiết) cho khu "Có thể bạn cũng thích" ở giỏ hàng.
 * Chỉ hiển thị và dẫn đường, dùng lại đúng các phần của trang chi tiết:
 * - Dữ liệu sản phẩm: window.products (ảnh, giá, mô tả, quy cách, lựa chọn).
 * - Thêm vào giỏ: window.addToCartWithFeedback (cùng hàm trang chi tiết dùng).
 * - Tùy chỉnh thiết kế: window.MemoriaCustomizationRouting + cùng dữ liệu bàn giao Studio như trang chi tiết.
 */
(() => {
  "use strict";
  const MAX_QTY = 99;
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} ₫`;
  let current = null;

  // Gom lựa chọn theo nhóm (ví dụ "Chất liệu"); chọn sẵn giá trị không thêm tiền như nút Thêm vào giỏ ở gợi ý.
  function optionGroups(product) {
    const groups = new Map();
    for (const option of Array.isArray(product.options) ? product.options : []) {
      if (!option.optionLabel) continue;
      if (!groups.has(option.optionLabel)) groups.set(option.optionLabel, []);
      groups.get(option.optionLabel).push(option);
    }
    return [...groups.entries()].map(([label, options]) => ({
      label, options, chosen: (options.find((option) => Number(option.surcharge) === 0) || options[0]).label,
    }));
  }

  function priceHtml(product) {
    const price = Number(product.price);
    const original = Number(product.originalPrice);
    return Number.isFinite(original) && original > price
      ? `<del aria-label="Giá gốc ${money(original)}">${money(original)}</del> <span class="quick-view__sale" aria-label="Giá khuyến mãi ${money(price)}">${money(price)}</span>`
      : `<span>${money(price)}</span>`;
  }

  function specsHtml(product) {
    const specs = product.specs && typeof product.specs === "object" ? Object.entries(product.specs).slice(0, 4) : [];
    if (!specs.length) return "";
    return `<dl class="quick-view__specs">${specs.map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
  }

  function render(product) {
    const images = [product.image, ...(Array.isArray(product.gallery) ? product.gallery : [])].filter(Boolean).slice(0, 4);
    const groups = optionGroups(product);
    return `
      <div class="quick-view__body">
        <button type="button" class="quick-view__close" data-quick-close aria-label="Đóng xem nhanh">✕</button>
        <div class="quick-view__media">
          <img class="quick-view__main" src="${esc(images[0] || "")}" alt="${esc(product.name)}" width="420" height="420">
          ${images.length > 1 ? `<div class="quick-view__thumbs" role="group" aria-label="Ảnh sản phẩm">${images.map((src, index) => `
            <button type="button" class="quick-view__thumb${index === 0 ? " is-active" : ""}" data-quick-image="${esc(src)}" aria-label="Xem ảnh ${index + 1}"${index === 0 ? ' aria-pressed="true"' : ' aria-pressed="false"'}>
              <img src="${esc(src)}" alt="" width="64" height="64" loading="lazy"></button>`).join("")}</div>` : ""}
        </div>
        <div class="quick-view__info">
          <h2 id="quick-view-title" class="quick-view__name">${esc(product.name)}</h2>
          <p class="quick-view__price">${priceHtml(product)}</p>
          ${product.description ? `<p class="quick-view__desc">${esc(product.description)}</p>` : ""}
          ${specsHtml(product)}
          ${groups.map((group, index) => `
            <fieldset class="quick-view__group">
              <legend>${esc(group.label)}</legend>
              <div class="quick-view__choices">${group.options.map((option) => `
                <label class="quick-view__choice">
                  <input type="radio" name="quick-opt-${index}" data-option-label="${esc(group.label)}" value="${esc(option.label)}" ${option.label === group.chosen ? "checked" : ""}>
                  <span>${esc(option.label)}${Number(option.surcharge) > 0 ? ` <small>+${money(option.surcharge)}</small>` : ""}</span>
                </label>`).join("")}</div>
            </fieldset>`).join("")}
          <div class="quick-view__qty">
            <span id="quick-view-qty-label">Số lượng</span>
            <div class="quick-view__stepper" role="group" aria-labelledby="quick-view-qty-label">
              <button type="button" data-quick-step="-1" aria-label="Giảm số lượng">−</button>
              <input type="number" id="quick-view-qty" value="1" min="1" max="${MAX_QTY}" inputmode="numeric" aria-label="Số lượng">
              <button type="button" data-quick-step="1" aria-label="Tăng số lượng">+</button>
            </div>
          </div>
          <p class="quick-view__note" role="status" aria-live="polite"></p>
          <div class="quick-view__actions">
            <button type="button" class="btn btn--primary" data-quick-customize>Tùy chỉnh thiết kế</button>
            <button type="button" class="btn btn--secondary" data-quick-add>Thêm vào giỏ</button>
          </div>
          <a class="quick-view__detail" href="product-detail.html?id=${Number(product.id)}">Xem chi tiết sản phẩm →</a>
        </div>
      </div>`;
  }

  const dialog = () => document.getElementById("quick-view");
  const note = (text, state = "info") => {
    const box = dialog()?.querySelector(".quick-view__note");
    if (!box) return;
    box.dataset.state = state;
    box.textContent = text;
  };
  function chosenOptions() {
    const chosen = {};
    dialog().querySelectorAll("input[data-option-label]:checked").forEach((input) => { chosen[input.dataset.optionLabel] = input.value; });
    return chosen;
  }
  function quantity() {
    const raw = dialog().querySelector("#quick-view-qty").value.trim();
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || value < 1) throw new Error("Vui lòng nhập số nguyên dương.");
    if (value > MAX_QTY) throw new Error(`Mỗi sản phẩm tối đa ${MAX_QTY} trong một dòng giỏ.`);
    return value;
  }

  // Giống nút "Tùy chỉnh thiết kế" của trang chi tiết: giữ lựa chọn và số lượng rồi mở Studio.
  async function customize(button) {
    const product = current?.product;
    const routing = window.MemoriaCustomizationRouting;
    if (!product || !routing?.getDestination) { note("Chưa mở được Studio. Hãy dùng Xem chi tiết sản phẩm.", "error"); return; }
    try {
      const qty = quantity();
      const destination = routing.getDestination(product.id);
      const entry = { product_id: Number(product.id), quantity: qty, options: chosenOptions(), personal_note: "",
        cart_item_id: null, guest_cart_item_id: null, source: "product-detail" };
      try {
        sessionStorage.setItem(routing.ENTRY_KEY, JSON.stringify(entry));
      } catch {
        throw new Error("Không thể giữ lựa chọn hiện tại. Vui lòng cho phép lưu trữ trình duyệt rồi thử lại.");
      }
      button.disabled = true;
      note("Đang mở bước tải ảnh…");
      if (!await routing.checkUploadEditor(destination)) { note("Màn tải ảnh của Studio đang chờ tích hợp. Lựa chọn của bạn đã được giữ lại."); return; }
      const slotCount = (product.photoUploadGroups || []).reduce((total, group) => total + Number(group.count), 0);
      if (!Number.isSafeInteger(slotCount) || slotCount < 1) throw new Error("Chưa tải được số ô ảnh của sản phẩm.");
      sessionStorage.setItem("memoria:product-studio-handoff", JSON.stringify({ ...entry, file_ids: [], slot_count: slotCount }));
      sessionStorage.setItem("memoria_studio_preview_quantity", String(qty));
      window.location.assign(destination.url);
    } catch (error) {
      note(error.message || "Không thể mở Studio.", "error");
    } finally {
      button.disabled = false;
    }
  }

  async function addToCart(button) {
    const product = current?.product;
    if (!product || typeof window.addToCartWithFeedback !== "function") return;
    try {
      const qty = quantity();
      const ok = await window.addToCartWithFeedback(product, qty, button, { options: chosenOptions() });
      if (ok) { dialog().close(); await current.onAdded?.(); }
    } catch (error) {
      note(error.message, "error");
    }
  }

  function ensureDialog() {
    let box = dialog();
    if (box) return box;
    box = document.createElement("dialog");
    box.id = "quick-view";
    box.className = "quick-view";
    box.setAttribute("aria-labelledby", "quick-view-title");
    document.body.appendChild(box);
    function selectImage(thumb) {
      if (thumb.classList.contains("is-active")) return;
      box.querySelector(".quick-view__main").src = thumb.dataset.quickImage;
      box.querySelectorAll("[data-quick-image]").forEach((item) => {
        item.classList.toggle("is-active", item === thumb);
        item.setAttribute("aria-pressed", String(item === thumb));
      });
    }
    box.addEventListener("pointerover", (event) => {
      if (event.pointerType !== "mouse") return;
      const thumb = event.target.closest("[data-quick-image]");
      if (thumb) selectImage(thumb);
    });
    box.addEventListener("click", (event) => {
      if (event.target === box || event.target.closest("[data-quick-close]")) { box.close(); return; }
      const thumb = event.target.closest("[data-quick-image]");
      if (thumb) selectImage(thumb);
      const step = event.target.closest("[data-quick-step]");
      if (step) {
        const input = box.querySelector("#quick-view-qty");
        const next = Math.min(MAX_QTY, Math.max(1, (Number(input.value) || 1) + Number(step.dataset.quickStep)));
        input.value = String(next);
        note("");
      }
      const customizeButton = event.target.closest("[data-quick-customize]");
      if (customizeButton) customize(customizeButton);
      const addButton = event.target.closest("[data-quick-add]");
      if (addButton) addToCart(addButton);
    });
    box.addEventListener("close", () => { current?.opener?.focus?.(); current = null; });
    return box;
  }

  function open(product, { onAdded } = {}) {
    if (!product || typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) {
      if (product) window.location.assign(`product-detail.html?id=${Number(product.id)}`);
      return;
    }
    const box = ensureDialog();
    current = { product, onAdded, opener: document.activeElement };
    box.innerHTML = render(product);
    box.showModal();
    box.querySelector("[data-quick-close]").focus();
  }

  window.MemoriaQuickView = { open };
})();
