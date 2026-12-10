/* Bước 1 của Luồng 1: chọn mẫu trước khi mở Photobooth. */
(function () {
  "use strict";

  const SUPPORTED = new Map([[1, "SP1"], [2, "SP2"], [3, "SP3"], [5, "SP5"]]);
  const products = (window.products || []).filter((product) => SUPPORTED.has(product.id));
  const list = document.querySelector("#studio-product-list");
  const summary = document.querySelector("#selected-product-summary");
  const continueLink = document.querySelector("#continue-photobooth");
  const error = document.querySelector("#studio-select-error");
  let selectedId = Number(new URLSearchParams(window.location.search).get("productId")) || null;

  const money = (value) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
  const details = (product) => {
    const group = product.photoUploadGroups?.[0];
    return {
      code: SUPPORTED.get(product.id),
      category: product.category === "photostrip" ? "Photostrip" : "Thiệp & Postcard",
      size: product.id === 5 ? "A5" : (product.filterAttributes?.sizes?.[0] || "—").replace(/\s*×\s*/g, "×").replace(/\s*cm$/, "cm"),
      photoText: group?.count === 1 ? "1 ô ảnh" : `${group?.count || 0} ô ảnh`,
      image: product.image,
    };
  };

  function card(product) {
    const item = details(product);
    const selected = product.id === selectedId;
    const element = document.createElement("article");
    element.className = `studio-product-card${selected ? " is-selected" : ""}`;
    element.dataset.productId = String(product.id);
    element.dataset.category = product.category;
    element.setAttribute("role", "button");
    element.setAttribute("tabindex", "0");
    element.setAttribute("aria-pressed", String(selected));
    element.innerHTML = `
      <div class="studio-product-card__image-wrap">
        <img class="studio-product-card__image" src="${item.image}" alt="${product.name}" loading="lazy" decoding="async">
        <span class="studio-product-card__selected"${selected ? "" : " hidden"}>✓ Đã chọn</span>
      </div>
      <div class="studio-product-card__body">
        <p class="studio-product-card__category">${item.category}</p>
        <h3>${product.name}</h3>
        <p class="studio-product-card__spec">${item.size} · ${item.photoText}</p>
        <div class="studio-product-card__footer"><strong>${money(product.price)}</strong></div>
      </div>`;
    element.addEventListener("click", () => select(product.id));
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        select(product.id);
      }
    });
    return element;
  }

  function render(filter = "all") {
    const visible = products.filter((product) => filter === "all" || product.category === filter);
    list.replaceChildren(...visible.map(card));
  }

  function select(id) {
    selectedId = id;
    const product = products.find((item) => item.id === id);
    if (!product) return;
    const item = details(product);
    summary.innerHTML = `ĐÃ CHỌN · <strong>${product.name}</strong><span>${item.size} · ${item.photoText} · ${money(product.price)}</span>`;
    continueLink.href = `photobooth.html?productId=${encodeURIComponent(id)}&flow=photobooth`;
    continueLink.classList.remove("is-disabled");
    continueLink.removeAttribute("aria-disabled");
    error.hidden = true;
    render(document.querySelector(".studio-filter__pill.is-active")?.dataset.filter || "all");
  }

  document.querySelectorAll(".studio-filter__pill").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll(".studio-filter__pill").forEach((item) => { item.classList.remove("is-active"); item.setAttribute("aria-pressed", "false"); });
    button.classList.add("is-active");
    button.setAttribute("aria-pressed", "true");
    render(button.dataset.filter);
  }));
  continueLink.addEventListener("click", (event) => {
    if (!selectedId) { event.preventDefault(); error.textContent = "Vui lòng chọn một mẫu khung trước khi tiếp tục."; error.hidden = false; }
  });
  render();
  if (products.some((product) => product.id === selectedId)) select(selectedId);
})();
