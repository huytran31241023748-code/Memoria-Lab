// Điều phối danh sách Admin: tìm kiếm, lọc, phân trang, render hàng, tạo sản phẩm và điều hướng detail/edit.
import { apiRequest } from "../core/api-client.js";
import { catalogImageUrl, mountProductCreate, mountProductDialogs, productStatus, setProductCategoryOptions } from "./product-dialogs.js";
import { mountProductDetail } from "./product-detail.js";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const timestamp = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
});
const filterLabels = { category: "Danh mục", status: "Trạng thái", has_qr: "Mã QR" };
const iconPaths = {
  eye: "M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  pencil: "m14.5 5.5 4 4 M4 20l4.5-1 11-11a2.83 2.83 0 0 0-4-4l-11 11L4 20Z",
};

// manageAdminProducts: khởi tạo và điều phối tương tác danh sách Admin.
export function manageAdminProducts(root, request = apiRequest) {
  const document = root.ownerDocument;
  const view = document.defaultView;
  const find = (selector) => root.querySelector(selector);
  const searchForm = find(".admin-products-search");
  const search = searchForm.elements.search;
  const filters = find("#admin-products-filters");
  const toggle = find("[data-product-filter-toggle]");
  const filterLabel = find("[data-product-filter-label]");
  const sort = find("[data-product-sort]");
  const chips = find("[data-product-chips]");
  const results = find("[data-product-results]");
  const loading = find("[data-product-loading]");
  const message = find("[data-product-message]");
  const notice = find("[data-product-notice]");
  const retry = find("[data-product-retry]");
  const clear = find("[data-product-clear]");
  const add = find("[data-product-create-open]");
  const addEmpty = find("[data-product-create-empty]");
  const table = find("[data-product-table]");
  const rows = find("[data-product-rows]");
  const pagination = find("[data-product-pagination]");
  const count = find("[data-product-count]");
  const pageLabel = find("[data-product-page]");
  const prev = find("[data-product-prev]");
  const next = find("[data-product-next]");
  const toast = find("[data-product-toast]");
  const toastText = find("[data-product-toast-text]");
  const toastClose = find("[data-product-toast-close]");
  const panel = root.closest("[data-admin-panel]");
  const detailRoot = panel.querySelector("[data-product-detail]");
  const listSections = [...panel.querySelectorAll("[data-product-list-only]")];
  const categories = new Map([...filters.elements.category.options].map((option) => [option.value, option.text]));
  let applied = {};
  let page = 1;
  let pending;
  let searchTimer;
  const dialogs = mountProductDialogs(root, { request, categories, currency, onArchive, onRemoval });
  const creator = mountProductCreate(root, { request, categories, onCreate });
  const detail = mountProductDetail(detailRoot, { request, categories, currency, timestamp, confirmChange: dialogs.confirmChange });

// element: xử lý một bước riêng của module giao diện.
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

// iconButton: xử lý một bước riêng của module giao diện.
  function iconButton(icon, label, href) {
    const button = element(href ? "a" : "button", undefined, "admin-products-icon-button");
    if (href) button.href = href;
    else button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const path = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", iconPaths[icon]);
    svg.append(path);
    button.append(svg);
    return button;
  }

// setFilterOpen: xử lý một bước riêng của module giao diện.
  function setFilterOpen(open) {
    if (open) {
      for (const key of Object.keys(filterLabels)) filters.elements[key].value = applied[key] || "";
    }
    filters.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }

// resetFilters: xử lý một bước riêng của module giao diện.
  function resetFilters() {
    applied = {};
    search.value = "";
    filters.reset();
    setFilterOpen(false);
    search.focus();
    reloadFirstPage();
  }

// renderChips: hiển thị bộ lọc đang áp dụng.
  function renderChips() {
    const selected = Object.entries(applied);
    chips.replaceChildren();
    chips.hidden = !selected.length;
    filterLabel.textContent = selected.length ? `Bộ lọc (${selected.length})` : "Bộ lọc";
    if (!selected.length) return;
    chips.append(element("span", "Đang lọc"));
    for (const [key, value] of selected) {
      const option = [...filters.elements[key].options].find((item) => item.value === value);
      const label = `${filterLabels[key]}: ${option?.text ?? value}`;
      const chip = element("button", `${label} ×`, "admin-products-chip");
      chip.type = "button";
      chip.setAttribute("aria-label", `Bỏ bộ lọc ${label}`);
      chip.addEventListener("click", () => {
        delete applied[key];
        setFilterOpen(false);
        toggle.focus();
        reloadFirstPage();
      });
      chips.append(chip);
    }
    const reset = element("button", "Xóa bộ lọc", "admin-products-reset");
    reset.type = "button";
    reset.addEventListener("click", resetFilters);
    chips.append(reset);
  }

// productPhoto: xử lý một bước riêng của module giao diện.
  function productPhoto(path) {
    const frame = element("span", undefined, "admin-products-photo");
    const fallback = element("span", "—");
    frame.append(fallback);
    const url = catalogImageUrl(path, view.location.href);
    if (!url) return frame;
    const image = element("img");
    image.src = url;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => { image.remove(); fallback.hidden = false; });
    fallback.hidden = true;
    frame.append(image);
    return frame;
  }

// productRow: tạo hàng sản phẩm từ dữ liệu API.
  function productRow(product) {
    const row = element("tr");
    const cell = (key, value) => {
      const node = element("td", undefined, `admin-products-${key}`);
      node.append(value);
      row.append(node);
    };
    cell("image", productPhoto(product.image_path));
    const name = element("a", product.name, "admin-products-name-link");
    name.href = `#products/${product.product_id}`;
    cell("name", name);
    cell("code", `SP${product.product_id}`);
    cell("category", element("span", product.category_name || categories.get(product.category_code) || product.category_code, "admin-products-category-label"));
    cell("price", currency.format(product.base_price));
    cell("components", `${product.component_count} thành phần`);
    const badge = element("span", productStatus(product.is_active, product.is_draft, product.is_removed), "admin-products-status-label");
    badge.dataset.active = String(product.is_active);
    cell("status", badge);
    const lastUpdate = product.updated_at ? new Date(product.updated_at) : null;
    if (lastUpdate && Number.isFinite(lastUpdate.getTime())) {
      const stamp = element("time", timestamp.format(lastUpdate));
      stamp.dateTime = lastUpdate.toISOString();
      cell("updated", stamp);
    } else {
      const blank = element("span", "—");
      blank.setAttribute("aria-label", "Chưa có mốc cập nhật");
      cell("updated", blank);
    }
    const quick = iconButton("eye", `Xem nhanh ${product.name}`);
    quick.dataset.quickProductId = product.product_id;
    quick.addEventListener("click", () => dialogs.open(product, quick));
    const edit = iconButton("pencil", `Chỉnh sửa ${product.name}`, `#products/${product.product_id}/edit`);
    const actions = element("div", undefined, "admin-products-row-actions");
    actions.append(quick);
    if (!product.is_removed) actions.append(edit);
    cell("operation", actions);
    return row;
  }

// showToast: xử lý một bước riêng của module giao diện.
  function showToast(text) {
    toast.dataset.visible = "true";
    toastText.textContent = text;
    toastClose.hidden = false;
  }

// onArchive: xử lý một bước riêng của module giao diện.
  async function onArchive({ id, name, changed }) {
    if (panel.hidden) return;
    showToast(changed ? `Đã ngừng kinh doanh ${name}.` : `${name} đã ngừng kinh doanh trước đó.`);
    if (!detailRoot.hidden) {
      detail.refresh();
      return;
    }
    search.focus();
    await load();
    if (document.activeElement === search && !table.hidden) {
      rows.querySelector(`[data-quick-product-id="${id}"]`)?.focus();
    }
  }

// onRemoval: xử lý một bước riêng của module giao diện.
  function onRemoval({ name, removed }) {
    if (panel.hidden) return;
    showToast(removed ? `Đã xóa ${name} khỏi danh mục.` : `Đã khôi phục ${name} về danh sách sản phẩm.`);
    if (removed) view.location.hash = "products";
    else detail.refresh();
  }

// onCreate: xử lý một bước riêng của module giao diện.
  function onCreate({ product_id: id, name, created }) {
    if (panel.hidden) return;
    showToast(created ? `Đã thêm ${name} (SP${id}) vào bản nháp.` : `Bản nháp ${name} (SP${id}) đã được lưu.`);
    applied = {};
    setFilterOpen(false);
    search.value = `SP${id}`;
    search.focus();
    reloadFirstPage();
  }

// showMessage: xử lý một bước riêng của module giao diện.
  function showMessage(text, { canRetry = false, canClear = false, canAdd = false } = {}) {
    message.hidden = false;
    retry.hidden = !canRetry;
    clear.hidden = !canClear;
    addEmpty.hidden = !canAdd;
    notice.textContent = text;
  }

// load: gửi request và cập nhật trạng thái tải/kết quả.
  async function load() {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const query = new URLSearchParams({ ...applied, page, sort: sort.value });
    const keyword = search.value.trim();
    if (keyword) query.set("search", keyword);
    message.hidden = table.hidden = pagination.hidden = true;
    loading.hidden = false;
    results.setAttribute("aria-busy", "true");
    try {
      const { data } = await request(`admin/products?${query}`, { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted) return;
      const { items, total, page_size: size } = data;
      if (Array.isArray(data.categories)) {
        categories.clear();
        for (const { code, name } of data.categories) categories.set(code, name);
        setProductCategoryOptions(filters.elements.category, categories);
        renderChips();
      }
      const last = Math.max(1, Math.ceil(total / size));
      if (page > last) {
        page = last;
        return load();
      }
      if (!items.length) {
        const isFiltered = Boolean(keyword || Object.keys(applied).length);
        showMessage(isFiltered ? "Không tìm thấy sản phẩm phù hợp." : "Danh mục chưa có sản phẩm.",
          { canClear: isFiltered, canAdd: !isFiltered });
        return;
      }
      rows.replaceChildren(...items.map(productRow));
      const start = (page - 1) * size + 1;
      count.textContent = `Hiển thị ${start}–${start + items.length - 1} / ${total} sản phẩm`;
      pageLabel.textContent = page;
      prev.disabled = page <= 1;
      next.disabled = page >= last;
      table.hidden = pagination.hidden = false;
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 401 || error.status === 403) {
        showMessage(error.status === 401 ? "Vui lòng đăng nhập lại để xem danh mục." : "Tài khoản này không có quyền xem danh mục.");
      } else {
        showMessage("Chưa tải được danh sách sản phẩm. Vui lòng thử lại.", { canRetry: true });
      }
    } finally {
      if (pending === controller) {
        loading.hidden = true;
        results.setAttribute("aria-busy", "false");
      }
    }
  }

// reloadFirstPage: xử lý một bước riêng của module giao diện.
  function reloadFirstPage() {
    view.clearTimeout(searchTimer);
    page = 1;
    renderChips();
    load();
  }

  search.addEventListener("input", () => {
    view.clearTimeout(searchTimer);
    searchTimer = view.setTimeout(reloadFirstPage, 220);
  });
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    reloadFirstPage();
  });
  toggle.addEventListener("click", () => setFilterOpen(filters.hidden));
  filters.addEventListener("submit", (event) => {
    event.preventDefault();
    applied = Object.fromEntries(Object.keys(filterLabels).map((key) => [key, filters.elements[key].value]).filter(([, value]) => value));
    setFilterOpen(false);
    toggle.focus();
    reloadFirstPage();
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !filters.hidden) {
      setFilterOpen(false);
      toggle.focus();
    }
  });
  sort.addEventListener("change", reloadFirstPage);
  retry.addEventListener("click", load);
  clear.addEventListener("click", resetFilters);
  add.addEventListener("click", creator.open);
  addEmpty.addEventListener("click", creator.open);
  toastClose.addEventListener("click", () => {
    toast.removeAttribute("data-visible");
    toastText.textContent = "";
    toastClose.hidden = true;
    search.focus();
  });
  prev.addEventListener("click", () => { page--; load(); });
  next.addEventListener("click", () => { page++; load(); });

// closeListLayers: xử lý một bước riêng của module giao diện.
  function closeListLayers() {
    pending?.abort();
    view.clearTimeout(searchTimer);
    setFilterOpen(false);
    dialogs.close();
    creator.close();
  }

// showRoute: định tuyến theo hash danh sách/chi tiết/chỉnh sửa.
  function showRoute() {
    const hash = view.location.hash;
    const detailRoute = hash.startsWith("#products/");
    panel.setAttribute("aria-labelledby", detailRoute ? "admin-product-detail-title" : "admin-products-heading");
    for (const section of listSections) section.hidden = detailRoute;
    if (detailRoute) {
      closeListLayers();
      const match = /^#products\/([1-9]\d{0,9})(\/edit)?$/.exec(hash);
      detail.load(match ? Number(match[1]) : null, Boolean(match?.[2]));
    } else {
      detail.close();
      load();
    }
  }

  panel.addEventListener("admin:pagechange", showRoute);
  view.addEventListener("hashchange", () => {
    if (panel.hidden) {
      closeListLayers();
      detail.close();
    }
  });
  if (!panel.hidden) showRoute();
}

const root = typeof document === "undefined" ? null : document.querySelector("#admin-products-content");
if (root) manageAdminProducts(root);
