/* Tìm, lọc và sắp xếp danh mục qua API sản phẩm. */
document.addEventListener("DOMContentLoaded", () => {
  const api = window.MemoriaProductApi;
  const list = document.getElementById("product-list");
  if (!api || !list) return;

  const search = document.getElementById("product-search");
  const searchForm = document.getElementById("product-search-form");
  const clearSearch = document.getElementById("clear-product-search");
  const categoryList = document.querySelector("[data-product-filters]");
  const sort = document.getElementById("product-sort");
  const status = document.getElementById("product-filter-status");
  const activeFilters = document.getElementById("product-active-filters");
  const filterCount = document.getElementById("product-filter-count");
  const trigger = document.getElementById("product-filter-trigger");
  const panel = document.getElementById("product-filter-panel");
  const filterForm = document.getElementById("product-filter-form");
  const facets = [
    { name: "price", label: "Giá" },
    { name: "qr", label: "Có mã QR" },
    { name: "size", label: "Kích thước" },
    { name: "material", label: "Chất liệu" },
    { name: "theme", label: "Chủ đề" },
  ];
  const ranges = {
    "under-100": [undefined, 99999],
    "100-150": [100000, 149999],
    "150-200": [150000, 199999],
    "over-200": [200000, undefined],
  };
  const sortValues = {
    default: "name_asc", "price-asc": "price_asc", "price-desc": "price_desc",
    name_asc: "name_asc", name_desc: "name_desc",
  };

  const pageParams = new URLSearchParams(location.search);
  const requestedCategory = pageParams.get("category");
  let submittedQuery = (pageParams.get("q") || "").trim().slice(0, 100);
  let activeCategory = "all";
  let categoriesLoaded = false;
  let appliedFilters = {};
  let controller;
  search.value = submittedQuery;

  function query() {
    const [minPrice, maxPrice] = ranges[appliedFilters.price] || [];
    return {
      search: submittedQuery || undefined,
      category: activeCategory === "all" ? undefined : activeCategory,
      material: appliedFilters.material,
      physical_size: appliedFilters.size,
      theme: appliedFilters.theme,
      min_price: minPrice,
      max_price: maxPrice,
      has_qr: appliedFilters.qr ? true : undefined,
      sort: sortValues[sort.value],
    };
  }

  function button(text, className, handler) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = text;
    element.addEventListener("click", handler);
    return element;
  }

  function renderControls() {
    categoryList.querySelectorAll("[data-filter]").forEach((item) => {
      const selected = item.dataset.filter === activeCategory;
      item.classList.toggle("category-btn--active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });

    const selected = facets.filter(({ name }) => appliedFilters[name]);
    filterCount.hidden = selected.length === 0;
    filterCount.textContent = selected.length;
    activeFilters.hidden = selected.length === 0;
    activeFilters.replaceChildren();

    for (const { name, label } of selected) {
      const field = filterForm.elements.namedItem(name);
      const text = name === "qr" ? label
        : `${label}: ${[...field.options].find(option => option.value === appliedFilters[name]).text}`;
      const chip = button(`${text} ×`, "product-active-filter", () => {
        delete appliedFilters[name];
        load();
        trigger.focus();
      });
      chip.setAttribute("aria-label", `Bỏ lọc ${text}`);
      activeFilters.append(chip);
    }

    if (selected.length) {
      activeFilters.append(button("Xóa bộ lọc", "product-clear-all", () => {
        appliedFilters = {};
        load();
        trigger.focus();
      }));
    }
  }

  function showMessage(message, actionLabel, action) {
    const empty = document.createElement("div");
    empty.className = "catalog-list-message";
    const copy = document.createElement("p");
    copy.textContent = message;
    empty.append(copy, button(actionLabel, "btn btn--secondary", action));
    list.replaceChildren(empty);
  }

  function clearCriteria() {
    activeCategory = "all";
    appliedFilters = {};
    search.value = "";
    submitSearch();
  }

  function showLoading() {
    if (list.querySelector(".product-card")) return;
    const placeholders = Array.from({ length: 4 }, () => {
      const element = document.createElement("div");
      element.className = "catalog-placeholder";
      element.setAttribute("aria-hidden", "true");
      return element;
    });
    list.replaceChildren(...placeholders);
  }

  async function load() {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    renderControls();
    list.setAttribute("aria-busy", "true");
    status.textContent = "Đang tải sản phẩm…";
    showLoading();

    try {
      const products = await api.list(query(), { signal: request.signal });
      if (controller !== request) return;
      // Kết quả lọc chỉ là một phần danh mục. Giỏ vẫn cần các sản phẩm ngoài bộ lọc.
      for (const product of products) {
        const index = window.products.findIndex(({ id }) => String(id) === String(product.id));
        if (index === -1) window.products.push(product);
        else window.products[index] = { ...window.products[index], originalPrice: null, promotion: null, ...product };
      }
      window.MemoriaCartStorage?.restore?.();

      status.textContent = `${products.length} sản phẩm`;
      if (products.length > 0) window.renderProducts(products, list);
      else showMessage("Không tìm thấy sản phẩm phù hợp.", "Xóa bộ lọc", clearCriteria);
    } catch (error) {
      if (error.name === "AbortError" || controller !== request) return;
      status.textContent = "Không tải được danh sách.";
      showMessage("Kết nối bị gián đoạn. Bạn có thể tải lại danh sách.", "Thử lại", categoriesLoaded ? load : initialize);
    } finally {
      if (controller === request) list.removeAttribute("aria-busy");
    }
  }

  function syncCatalogLocation() {
    const url = new URL(location.href);
    if (submittedQuery) url.searchParams.set("q", submittedQuery);
    else url.searchParams.delete("q");
    if (activeCategory !== "all") url.searchParams.set("category", activeCategory);
    else url.searchParams.delete("category");
    history.replaceState(history.state, "", url);
  }

  function submitSearch() {
    submittedQuery = search.value.trim().slice(0, 100);
    clearSearch.hidden = !search.value;
    syncCatalogLocation();
    load();
  }

  function repositionPanel() {
    if (!panel.open) return;
    const anchor = trigger.getBoundingClientRect();
    const { width, height } = panel.getBoundingClientRect();
    const left = Math.max(12, Math.min(anchor.right - width, innerWidth - width - 12));
    const top = anchor.bottom + height + 20 <= innerHeight
      ? anchor.bottom + 8 : Math.max(12, anchor.top - height - 8);
    panel.style.setProperty("--catalog-panel-left", `${left}px`);
    panel.style.setProperty("--catalog-panel-top", `${top}px`);
  }

  trigger.addEventListener("click", () => {
    facets.forEach(({ name }) => {
      const field = filterForm.elements.namedItem(name);
      if (name === "qr") field.checked = Boolean(appliedFilters[name]);
      else field.value = appliedFilters[name] || "";
    });
    panel.showModal();
    trigger.setAttribute("aria-expanded", "true");
    repositionPanel();
  });
  document.getElementById("close-product-filters").addEventListener("click", () => panel.close());
  document.getElementById("reset-product-filters").addEventListener("click", () => filterForm.reset());
  panel.addEventListener("click", event => {
    if (event.target === panel) panel.close();
  });
  panel.addEventListener("close", () => {
    trigger.setAttribute("aria-expanded", "false");
    trigger.focus();
  });
  filterForm.addEventListener("submit", event => {
    event.preventDefault();
    const draft = new FormData(filterForm);
    appliedFilters = Object.fromEntries(facets.map(({ name }) => [name, draft.get(name) || ""]));
    panel.close();
    load();
  });
  window.addEventListener("resize", repositionPanel);
  categoryList.addEventListener("click", (event) => {
    const item = event.target.closest("[data-filter]");
    if (!item || item.dataset.filter === activeCategory) return;
    activeCategory = item.dataset.filter;
    syncCatalogLocation();
    load();
  });
  sort.addEventListener("change", load);
  searchForm.addEventListener("submit", event => { event.preventDefault(); submitSearch(); });
  search.addEventListener("input", () => { clearSearch.hidden = !search.value; });
  clearSearch.addEventListener("click", () => { search.value = ""; submitSearch(); search.focus(); });
  clearSearch.hidden = !search.value;
  async function initialize() {
    list.setAttribute("aria-busy", "true");
    status.textContent = "Đang tải sản phẩm…";
    showLoading();
    try {
      const choices = await api.categories();
      for (const { code, name } of choices) {
        const item = document.createElement("button");
        item.className = "category-btn";
        item.type = "button";
        item.dataset.filter = code;
        item.textContent = name;
        item.setAttribute("aria-controls", "product-list");
        categoryList.append(item);
      }
      categoriesLoaded = true;
      if (choices.some(({ code }) => code === requestedCategory)) activeCategory = requestedCategory;
      syncCatalogLocation();
    } catch {
      status.textContent = "Không tải được danh sách.";
      list.removeAttribute("aria-busy");
      showMessage("Chưa tải được danh mục sản phẩm.", "Thử lại", initialize);
      return;
    }
    load();
  }
  initialize();
});
