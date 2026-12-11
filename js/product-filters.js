/* Memoria Lab: tìm kiếm, lọc và sắp xếp sản phẩm qua API backend. */
document.addEventListener("DOMContentLoaded", () => {
  const api = window.MemoriaProductApi;
  const list = document.getElementById("product-list");
  const filterGroup = document.querySelector("[data-product-filters]");
  const buttons = Array.from(filterGroup?.querySelectorAll("[data-filter]") || []);
  const search = document.getElementById("product-search");
  const form = document.getElementById("product-search-form");
  const clearSearch = document.getElementById("clear-product-search");
  const material = document.getElementById("product-material-filter");
  const size = document.getElementById("product-size-filter");
  const theme = document.getElementById("product-style-filter");
  const price = document.getElementById("product-price-filter");
  const sort = document.getElementById("product-sort");
  const heading = document.getElementById("product-list-title");
  const status = document.getElementById("product-filter-status");
  const activeFilters = document.getElementById("product-active-filters");
  const filterCount = document.getElementById("product-filter-count");
  const filterPanel = document.querySelector(".product-filter-panel");
  const resetFilters = document.getElementById("reset-product-filters");
  if (!api || !list) return;

  let activeCategory = "all";
  let controller;
  let sequence = 0;
  const params = new URLSearchParams(location.search);
  if (search && params.has("q")) search.value = params.get("q").slice(0, 100);
  if (filterGroup) filterGroup.hidden = false;

  const priceLabels = {
    "under-100": "Dưới 100.000đ",
    "100-150": "100.000đ – dưới 150.000đ",
    "150-200": "150.000đ – dưới 200.000đ",
    "over-200": "Từ 200.000đ trở lên"
  };

  function filters() {
    const result = {
      search: search?.value.trim() || undefined,
      category: activeCategory === "all" ? undefined : activeCategory,
      material: material?.value || undefined,
      physical_size: size?.value || undefined,
      theme: theme?.value || undefined,
      sort: ({default:"name_asc","price-asc":"price_asc","price-desc":"price_desc"})[sort?.value || "default"]
    };
    const ranges = {
      "under-100": [undefined, 99999],
      "100-150": [100000, 149999],
      "150-200": [150000, 199999],
      "over-200": [200000, undefined]
    };
    const range = ranges[price?.value];
    if (range) {
      result.min_price = range[0];
      result.max_price = range[1];
    }
    return result;
  }

  function selectedFilters() {
    const selected = [];
    if (search?.value.trim()) selected.push({ key: "search", label: "Từ khóa", value: search.value.trim() });
    if (activeCategory !== "all") {
      const category = buttons.find(button => button.dataset.filter === activeCategory);
      selected.push({ key: "category", label: "Danh mục", value: category?.textContent.trim() || activeCategory });
    }
    if (material?.value) selected.push({ key: "material", label: "Chất liệu", value: material.value });
    if (size?.value) selected.push({ key: "size", label: "Kích thước", value: size.value });
    if (theme?.value) selected.push({ key: "theme", label: "Chủ đề", value: theme.value });
    if (price?.value) selected.push({ key: "price", label: "Giá", value: priceLabels[price.value] || price.value });
    return selected;
  }

  function renderActiveFilters() {
    if (!activeFilters) return;
    const selected = selectedFilters();
    activeFilters.replaceChildren();
    activeFilters.hidden = selected.length === 0;
    if (filterCount) {
      filterCount.hidden = selected.length === 0;
      filterCount.textContent = String(selected.length);
    }
    selected.forEach(item => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "product-active-filter";
      chip.dataset.removeFilter = item.key;
      chip.setAttribute("aria-label", `Xóa bộ lọc ${item.label}: ${item.value}`);
      chip.append(document.createTextNode(`${item.label}: ${item.value} `));
      const close = document.createElement("span");
      close.setAttribute("aria-hidden", "true");
      close.textContent = "×";
      chip.append(close);
      activeFilters.append(chip);
    });
    if (selected.length) {
      const clearAll = document.createElement("button");
      clearAll.type = "button";
      clearAll.className = "product-clear-all";
      clearAll.dataset.removeFilter = "all";
      clearAll.textContent = "Xóa tất cả";
      activeFilters.append(clearAll);
    }
  }

  function setStatus(message, isError = false) {
    if (!status) return;
    status.hidden = !message;
    status.textContent = message || "";
    status.dataset.state = isError ? "error" : "info";
  }

  function resetOne(key) {
    if (key === "all" || key === "search") {
      if (search) search.value = "";
    }
    if (key === "all" || key === "category") activeCategory = "all";
    if (key === "all" || key === "material") if (material) material.value = "";
    if (key === "all" || key === "size") if (size) size.value = "";
    if (key === "all" || key === "theme") if (theme) theme.value = "";
    if (key === "all" || key === "price") if (price) price.value = "";
    renderActiveFilters();
    load();
  }

  async function load() {
    const current = ++sequence;
    controller?.abort();
    controller = new AbortController();
    list.setAttribute("aria-busy", "true");
    list.innerHTML = '<p class="product-render-message" role="status">Đang tải sản phẩm…</p>';
    if (clearSearch) clearSearch.hidden = !(search?.value.trim());
    try {
      const products = await api.list(filters(), { signal: controller.signal });
      if (current !== sequence) return;
      window.products.splice(0, window.products.length, ...products);
      window.MemoriaCartStorage?.restore?.();
      if (typeof window.renderProducts === "function") {
        window.renderProducts(products, list);
      } else {
        list.textContent = "Không thể hiển thị danh sách sản phẩm.";
      }
      buttons.forEach(button => {
        const selected = button.dataset.filter === activeCategory;
        button.classList.toggle("category-btn--active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      if (heading) {
        heading.textContent = activeCategory === "all"
          ? "Tất cả sản phẩm"
          : buttons.find(button => button.dataset.filter === activeCategory)?.textContent.trim() || "Sản phẩm";
      }
      renderActiveFilters();
      const hasCriteria = selectedFilters().length > 0 || sort?.value !== "default";
      setStatus(products.length
        ? (hasCriteria ? `Tìm thấy ${products.length} sản phẩm phù hợp.` : "")
        : "Không tìm thấy sản phẩm phù hợp. Bạn hãy thay đổi điều kiện tìm kiếm.");
    } catch (error) {
      if (error.name === "AbortError" || current !== sequence) return;
      list.replaceChildren();
      const message = document.createElement("p");
      message.className = "product-render-message";
      message.setAttribute("role", "alert");
      message.textContent = "Không thể tải danh sách sản phẩm. Vui lòng thử tải lại.";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn btn--secondary";
      retry.textContent = "Thử lại";
      retry.addEventListener("click", load);
      list.append(message, retry);
      setStatus(error.message || "Có lỗi khi tải dữ liệu.", true);
    } finally {
      if (current === sequence) list.removeAttribute("aria-busy");
    }
  }

  buttons.forEach(button => button.addEventListener("click", () => {
    activeCategory = button.dataset.filter || "all";
    load();
  }));
  form?.addEventListener("submit", event => { event.preventDefault(); load(); });
  search?.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); load(); }
  });
  clearSearch?.addEventListener("click", () => resetOne("search"));
  [material, size, theme, price, sort].forEach(control => control?.addEventListener("change", load));
  activeFilters?.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-filter]");
    if (button) resetOne(button.dataset.removeFilter);
  });
  resetFilters?.addEventListener("click", () => resetOne("all"));
  load();
});
