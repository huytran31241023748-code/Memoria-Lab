/* Chọn sản phẩm và khung trước khi mở Photobooth. */
(async function () {
  "use strict";

  const SUPPORTED = new Map([[1, "SP1"], [2, "SP2"], [3, "SP3"], [5, "SP5"]]);
  let products = [];
  const list = document.querySelector("#studio-product-list");
  const summary = document.querySelector("#selected-product-summary");
  const continueLink = document.querySelector("#continue-photobooth");
  const error = document.querySelector("#studio-select-error");
  const frameSection = document.querySelector("#studio-select-frames");
  const frameOptions = document.querySelector("#studio-frame-options");
  const frames = window.MemoriaStudioFrames;
  const query = new URLSearchParams(window.location.search);
  const requestedId = Number(query.get("productId"));
  let selectedId = null;

  const money = (value) => `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)}đ`;
  const normalizeSize = (value) => String(value || "—").replace(/^(\d+)\s*x\s*(\d+)\s*cm$/i, "$1 × $2 cm");
  const details = (product) => {
    const group = product.photoUploadGroups?.[0];
    return {
      category: product.categoryName || (product.category === "photostrip" ? "Photostrip" : "Thiệp & Postcard"),
      size: normalizeSize(group?.physicalSize || product.filterAttributes?.sizes?.[0]),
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

    const imageWrap = document.createElement("div");
    imageWrap.className = "studio-product-card__image-wrap";
    const image = document.createElement("img");
    image.className = "studio-product-card__image";
    image.src = item.image || "";
    image.alt = product.name;
    image.loading = "lazy";
    image.decoding = "async";
    const selectedLabel = document.createElement("span");
    selectedLabel.className = "studio-product-card__selected";
    selectedLabel.hidden = !selected;
    selectedLabel.textContent = "✓ Đã chọn";
    imageWrap.append(image, selectedLabel);

    const body = document.createElement("div");
    body.className = "studio-product-card__body";
    const category = document.createElement("p");
    category.className = "studio-product-card__category";
    category.textContent = item.category;
    const name = document.createElement("h3");
    name.textContent = product.name;
    const spec = document.createElement("p");
    spec.className = "studio-product-card__spec";
    spec.textContent = `${item.size} · ${item.photoText}`;
    const footer = document.createElement("div");
    footer.className = "studio-product-card__footer";
    const price = document.createElement("strong");
    price.textContent = money(product.price);
    footer.append(price);
    body.append(category, name, spec, footer);
    element.append(imageWrap, body);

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
    if (!visible.length) {
      const empty = document.createElement("p");
      empty.className = "studio-select-error";
      empty.textContent = "Hiện chưa có sản phẩm phù hợp.";
      list.replaceChildren(empty);
      return;
    }
    list.replaceChildren(...visible.map(card));
  }

  function select(id, revealFrames = false) {
    if (!products.some((product) => product.id === id)) return;
    selectedId = id;
    frameSection.hidden = false;
    error.hidden = true;
    for (const element of list.querySelectorAll("[data-product-id]")) {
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
    if (!product) {
      continueLink.classList.add("is-disabled");
      continueLink.setAttribute("aria-disabled", "true");
      continueLink.href = "photobooth.html";
      return;
    }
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
    input.checked = Boolean(query.get("frame") && frames.resolve(query.get("frame"))?.id === frame.id);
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

  async function loadProducts() {
    list.setAttribute("aria-busy", "true");
    list.replaceChildren();
    error.hidden = true;
    try {
      if (!window.MemoriaProductApi?.list || !window.MemoriaProductApi?.detail) throw new Error("Chưa tải được API sản phẩm.");
      const catalog = await window.MemoriaProductApi.list();
      const supported = (Array.isArray(catalog) ? catalog : [])
        .filter((product) => SUPPORTED.has(Number(product.id)))
        .map((product) => ({ ...product, id: Number(product.id) }));
      const results = await Promise.allSettled(supported.map((product) => window.MemoriaProductApi.detail(product.id)));
      products = results.flatMap(({ status, value }) => status === "fulfilled"
        && value?.studioTemplates?.some((template) => Number(template.componentNo) === 1)
        ? [{ ...value, id: Number(value.id) }] : []);
      selectedId = products.some((product) => product.id === requestedId) ? requestedId : null;
      render();
      if (selectedId !== null) select(selectedId);
      if (results.some(({ status }) => status === "rejected")) {
        error.textContent = "Một số sản phẩm chưa tải được mẫu. Vui lòng tải lại trang.";
        error.hidden = false;
      } else if (!products.length) {
        error.textContent = "Hiện chưa có sản phẩm cho luồng Sáng tạo.";
        error.hidden = false;
      }
    } catch (cause) {
      products = [];
      render();
      error.textContent = cause.message || "Không thể tải sản phẩm. Vui lòng thử lại.";
      error.hidden = false;
      continueLink.classList.add("is-disabled");
      continueLink.setAttribute("aria-disabled", "true");
    } finally {
      list.removeAttribute("aria-busy");
    }
  }

  void loadProducts();
})();
