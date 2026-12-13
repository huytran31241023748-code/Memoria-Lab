/* Chọn sản phẩm và khung trước khi mở Photobooth. */
(async function () {
  "use strict";

  const SUPPORTED = new Map([[1, "SP1"], [2, "SP2"], [3, "SP3"], [5, "SP5"]]);
  const templateCodes = {1:"TPL-PS-01", 2:"TPL-PS-02", 3:"TPL-PC-01", 5:"TPL-CD-01"};
  const candidates = (window.products || []).filter(product => SUPPORTED.has(product.id));
  const list = document.querySelector("#studio-product-list");
  const summary = document.querySelector("#selected-product-summary");
  const continueLink = document.querySelector("#continue-photobooth");
  const error = document.querySelector("#studio-select-error");
  const frameSection = document.querySelector("#studio-select-frames");
  const frameOptions = document.querySelector("#studio-frame-options");
  const frames = window.MemoriaStudioFrames;
  const query = new URLSearchParams(window.location.search);
  const requestedId = Number(query.get("productId"));
  const available = await Promise.allSettled(candidates.map(async product => {
    const response = await fetch("/api/products/" + product.id, {cache:"no-store"});
    if (!response.ok) throw Error("catalog");
    const {data} = await response.json();
    return data.studioTemplates.some(t => t.templateCode === templateCodes[product.id]) ? product : null;
  }));
  const products = available.filter(result => result.status === "fulfilled" && result.value).map(result => result.value);
  if (!products.length || available.some(result => result.status === "rejected")) {
    error.hidden = false;
    error.textContent = products.length ? "Một số sản phẩm chưa tải được mẫu." : "Chưa có mẫu khả dụng. Vui lòng tải lại trang.";
  }
  let selectedId = products.some((product) => product.id === requestedId) ? requestedId : null;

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
    element.addEventListener("click", () => select(product.id, true));
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        select(product.id, true);
      }
    });
    return element;
  }

  function render(filter = "all") {
    const visible = products.filter((product) => filter === "all" || product.category === filter);
    list.replaceChildren(...visible.map(card));
  }

  function select(id, revealFrames = false) {
    selectedId = id;
    frameSection.hidden = false;
    error.hidden = true;
    for (const element of list.children) {
      const selected = Number(element.dataset.productId) === id;
      element.classList.toggle("is-selected", selected);
      element.setAttribute("aria-pressed", String(selected));
      element.querySelector(".studio-product-card__selected").hidden = !selected;
    }
    syncContinue();
    if (revealFrames) {
      (frameOptions.querySelector("input:checked") || frameOptions.querySelector("input"))?.focus({ preventScroll: true });
      frameSection.scrollIntoView?.({ block: "nearest" });
    }
  }

  function syncContinue() {
    const product = products.find((item) => item.id === selectedId);
    if (!product) return;
    const input = frameOptions.querySelector("input:checked");
    const frame = input ? frames.resolve(input.value) : null;
    const title = document.createElement("strong");
    const caption = document.createElement("span");
    title.textContent = product.name;
    caption.textContent = frame?.label || "Chọn khung ảnh";
    summary.replaceChildren(title, caption);
    if (!frame) return;
    const destination = new URLSearchParams({ productId: selectedId, flow: "photobooth", frame: frame.id });
    continueLink.href = "photobooth.html?" + destination;
    continueLink.classList.remove("is-disabled");
    continueLink.removeAttribute("aria-disabled");
    error.hidden = true;
  }

  document.querySelectorAll(".studio-filter__pill").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll(".studio-filter__pill").forEach((item) => { item.classList.remove("is-active"); item.setAttribute("aria-pressed", "false"); });
    button.classList.add("is-active");
    button.setAttribute("aria-pressed", "true");
    render(button.dataset.filter);
  }));
  for (const frame of frames.options) {
    const label = document.createElement("label");
    label.className = "studio-frame-option";
    label.dataset.frame = frame.id;
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "studio-frame";
    input.value = frame.id;
    input.checked = Boolean(selectedId && query.get("frame") && frames.resolve(query.get("frame")).id === frame.id);
    const caption = document.createElement("span");
    caption.textContent = frame.label;
    label.append(input, caption);
    frameOptions.append(label);
  }
  frameOptions.addEventListener("change", syncContinue);
  continueLink.addEventListener("click", (event) => {
    if (continueLink.getAttribute("aria-disabled") !== "true") return;
    event.preventDefault();
    error.textContent = selectedId ? "Vui lòng chọn khung ảnh." : "Vui lòng chọn sản phẩm trước.";
    error.hidden = false;
    error.scrollIntoView?.({ block: "nearest" });
  });
  render();
  if (products.some((product) => product.id === selectedId)) select(selectedId);
})();
