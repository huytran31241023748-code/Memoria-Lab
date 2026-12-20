// Giao diện quản trị danh mục: tải danh sách/chi tiết, lọc, tạo, đổi tên và đổi trạng thái qua API.
import { apiRequest } from "../core/api-client.js";
import { catalogImageUrl } from "./product-dialogs.js";

const resource = "admin/product-categories";
const icons = {
  photostrip: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M7 9h10M7 15h10"/>',
  cards: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m4 7 8 6 8-6"/>',
  frames: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m5 17 4-4 3 3 3-4 4 5"/><circle cx="9" cy="9" r="1.5"/>',
  combo: '<rect x="4" y="10" width="16" height="4" rx="1"/><path d="M6 14v6h12v-6M12 10v10M12 10s-5 0-5-3a2 2 0 1 1 4 0l1 3Zm0 0s5 0 5-3a2 2 0 1 0-4 0l-1 3Z"/>',
};
const folder = '<path d="M3 7h7l2 2h9v10H3zM3 7V5h9l2 2h7v2"/>';
const number = new Intl.NumberFormat("vi-VN");
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

// searchText: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
function searchText(value) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").trim();
}

// showStatus: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
function showStatus(element, active) {
  element.textContent = active ? "Đang hoạt động" : "Ngừng hoạt động";
  element.dataset.state = active ? "active" : "inactive";
}

// statusAction: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
function statusAction(active) {
  return active ? "Ngừng hoạt động" : "Bật hoạt động";
}

// showUpdated: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
function showUpdated(time, placeholder, value) {
  time.hidden = !value;
  placeholder.hidden = Boolean(value);
  if (value) {
    time.dateTime = value;
    time.textContent = dateTime.format(new Date(value));
  }
}

// createProductRow: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
function createProductRow(document, product) {
  const item = document.createElement("li");
  const imagePath = catalogImageUrl(product.image_path, document.baseURI);
  const visual = document.createElement(imagePath ? "img" : "span");
  if (imagePath) {
    visual.src = imagePath;
    visual.alt = "";
    visual.loading = "lazy";
  } else {
    visual.className = "category-product-placeholder";
    visual.setAttribute("aria-hidden", "true");
  }

  const info = document.createElement("div");
  const name = document.createElement("a");
  name.href = "#products/" + product.product_id;
  name.textContent = product.name;
  const meta = document.createElement("span");
  meta.className = "category-product-meta";
  meta.textContent = ["SP" + product.product_id, product.sizes].filter(Boolean).join(" · ");
  info.append(name, meta);

  const price = document.createElement("span");
  price.className = "category-product-price";
  price.textContent = money.format(Number(product.base_price));
  item.append(visual, info, price);
  return item;
}

// mountAdminCategories: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
export function mountAdminCategories(root, request = apiRequest) {
  if (!root || root.dataset.categoriesMounted === "true") return;
  root.dataset.categoriesMounted = "true";
  const document = root.ownerDocument;
  const view = document.defaultView;
  const find = (name, scope = root) => scope.querySelector("[data-category-" + name + "]");
  const write = (name, value, scope = root) => { find(name, scope).textContent = value; };
  const message = (key, value) => {
    const node = find(key);
    node.hidden = !value;
    node.textContent = value;
  };

  const search = find("search");
  const status = find("status");
  const table = find("table");
  const rows = find("rows");
  const empty = find("empty");
  const emptyAction = find("empty-action");
  const add = find("add");
  const detail = find("detail");
  const edit = find("edit");
  const confirm = find("confirm");
  const nameInput = find("edit-name");
  const results = find("results");
  let categories = [];
  let currentCategory = null;
  let listRequest;
  let detailRequest;
  let ready = false;
  let saving = false;
  let requestId;
  let noticeTimer;

// createCategoryRow: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function createCategoryRow(category) {
    const row = find("row").content.firstElementChild.cloneNode(true);
    row.dataset.code = category.code;
    write("name", category.name, row);
    write("description", category.description || "Chưa có mô tả.", row);
    write("product-count", number.format(category.product_count) + " sản phẩm", row);
    showStatus(find("badge", row), category.is_active);
    write('action="status"', statusAction(category.is_active), row);

    const tile = find("tile", row);
    tile.dataset.code = category.code;
    tile.innerHTML = '<svg viewBox="0 0 24 24">' + (icons[category.code] || folder) + "</svg>";
    find('action="detail"', row).setAttribute("aria-label", "Chi tiết " + category.name);
    row.querySelector("summary").setAttribute("aria-label", "Thao tác với " + category.name);
    return row;
  }

// render: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function render() {
    const term = searchText(search.value);
    const matches = categories.filter((category) => (
      (status.value === "all" || category.is_active === (status.value === "active"))
      && searchText(category.name + " " + category.code).includes(term)
    ));
    rows.replaceChildren(...matches.map(createCategoryRow));
    table.hidden = matches.length === 0;
    empty.hidden = matches.length > 0;
    write("empty-title", categories.length ? "Không tìm thấy danh mục" : "Chưa có danh mục sản phẩm");
    write("empty-text", categories.length ? "Thử tên khác hoặc thay đổi bộ lọc trạng thái." : "Thêm danh mục để sắp xếp sản phẩm.");
    emptyAction.hidden = !categories.length;
    emptyAction.textContent = "Xóa bộ lọc";

    const totalProducts = categories.reduce((total, item) => total + item.product_count, 0);
    const lastUpdate = categories.reduce((latest, item) => item.updated_at > latest ? item.updated_at : latest, "");
    write("count", "Hiển thị " + number.format(matches.length) + "/" + number.format(categories.length)
      + " danh mục · " + number.format(totalProducts) + " sản phẩm");
    showUpdated(find("updated"), find("no-update"), lastUpdate);
    find("footer").hidden = false;
  }

  async function load() {
    listRequest?.abort();
    const pending = new view.AbortController();
    listRequest = pending;
    ready = false;
    table.hidden = empty.hidden = find("footer").hidden = add.disabled = true;
    find("loading").hidden = false;
    results.setAttribute("aria-busy", "true");
    try {
      const { data } = await request(resource, { cache: "no-store", signal: pending.signal });
      if (pending.signal.aborted) return;
      categories = data;
      ready = true;
      add.disabled = false;
      render();
    } catch (error) {
      if (pending.signal.aborted) return;
      write("empty-title", "Không tải được danh mục");
      const permissionDenied = error.status === 401 || error.status === 403;
      write("empty-text", permissionDenied
        ? error.status === 401 ? "Vui lòng đăng nhập lại bằng tài khoản quản trị." : "Tài khoản này không có quyền quản lý danh mục."
        : "Kiểm tra kết nối rồi thử tải lại danh sách.");
      empty.hidden = false;
      emptyAction.hidden = permissionDenied;
      emptyAction.textContent = "Thử lại";
    } finally {
      if (listRequest === pending) {
        find("loading").hidden = true;
        results.setAttribute("aria-busy", "false");
      }
    }
  }

// setStatus: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function setStatus(value) {
    status.value = value;
    root.querySelector('input[name="category-state"][value="' + value + '"]').checked = true;
  }

// resetFilters: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function resetFilters() {
    search.value = "";
    setStatus("all");
    render();
    search.focus();
  }

// renderDetail: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function renderDetail(category) {
    const { products } = category;
    write("detail-name", category.name);
    write("detail-label", category.name);
    write("detail-code", category.code);
    write("detail-description", category.description || "Chưa có mô tả.");
    write("detail-count", number.format(products.length) + " sản phẩm");
    showStatus(find("detail-status"), category.is_active);
    showUpdated(find("detail-updated"), find("detail-no-update"), category.updated_at);
    write("detail-toggle", statusAction(category.is_active));
    find("detail-toggle").classList.toggle("category-button-danger", category.is_active);
    find("products").replaceChildren(...products.map((product) => createProductRow(document, product)));
    find("products").hidden = products.length === 0;
    find("products-empty").hidden = products.length > 0;
    find("detail-body").hidden = find("detail-toggle").hidden = find("detail-edit").hidden = false;
    message("detail-message", "");
  }

  async function showDetail(category) {
    detailRequest?.abort();
    const pending = new view.AbortController();
    detailRequest = pending;
    write("detail-name", category.name);
    showStatus(find("detail-status"), category.is_active);
    find("detail-body").hidden = find("detail-toggle").hidden = find("detail-edit").hidden = true;
    message("detail-message", "Đang tải sản phẩm thuộc danh mục…");
    if (!detail.open) detail.showModal();
    try {
      const { data } = await request(resource + "/" + category.code, { cache: "no-store", signal: pending.signal });
      if (!pending.signal.aborted) {
        currentCategory = data;
        renderDetail(data);
      }
    } catch (error) {
      if (!pending.signal.aborted) message("detail-message", error.message);
    }
  }

// setNameError: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function setNameError(value) {
    message("error", value);
    if (value) nameInput.setAttribute("aria-invalid", "true");
    else nameInput.removeAttribute("aria-invalid");
  }

// showForm: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function showForm(category = null) {
    currentCategory = category;
    if (detail.open) detail.close();
    write("form-title", category ? "Chỉnh sửa danh mục" : "Thêm danh mục");
    write("form-intro", category ? "Cập nhật tên hiển thị của danh mục." : "Nhập thông tin để tạo danh mục sản phẩm.");
    write("form-submit", category ? "Lưu thay đổi" : "Thêm danh mục");
    find("edit-meta").hidden = !category;
    find("edit-context").hidden = !category;
    find("create-fields").hidden = Boolean(category);
    if (category) {
      write("edit-code", category.code);
      write("edit-description", category.description || "Chưa có mô tả.");
      showStatus(find("edit-status"), category.is_active);
    } else {
      requestId = view.crypto.randomUUID();
    }
    nameInput.value = category?.name ?? "";
    find("create-description").value = "";
    find("create-status").value = "active";
    setNameError("");
    message("save-error", "");
    edit.showModal();
    nameInput.select();
  }

// showConfirmation: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function showConfirmation(category) {
    currentCategory = category;
    const action = statusAction(category.is_active);
    write("confirm-title", action + " danh mục?");
    const outcome = category.is_active
      ? "Danh mục sẽ ẩn khỏi bộ lọc của cửa hàng. Sản phẩm vẫn giữ trạng thái bán hiện tại."
      : "Danh mục sẽ xuất hiện lại trong bộ lọc của cửa hàng.";
    write("confirm-message", "Bạn muốn " + action.toLocaleLowerCase("vi") + " danh mục “" + category.name + "”? " + outcome);
    write("confirm-submit", action);
    find("confirm-submit").classList.toggle("category-button-danger-fill", category.is_active);
    message("confirm-error", "");
    confirm.showModal();
  }

// focusCategory: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function focusCategory(category) {
    const focusTarget = rows.querySelector('tr[data-code="' + category.code + '"] button');
    (focusTarget || search).focus();
  }

// recordChange: xử lý một bước giao diện quản trị danh mục, tách biệt với truy vấn API và phần render.
  function recordChange(data, notice) {
    currentCategory = { ...currentCategory, ...data };
    const index = categories.findIndex(({ code }) => code === data.code);
    if (index === -1) categories.push(data);
    else categories[index] = data;
    render();
    if (detail.open) renderDetail(currentCategory);
    else focusCategory(currentCategory);
    view.clearTimeout(noticeTimer);
    write("notice", notice);
    noticeTimer = view.setTimeout(() => write("notice", ""), 4500);
  }

  async function submit(dialog, button, path, method, body, onSuccess, errorTarget) {
    if (saving) return;
    saving = true;
    const controls = [...dialog.querySelectorAll("input, textarea, select, button")];
    controls.forEach((control) => { control.disabled = true; });
    const label = button.textContent;
    button.textContent = "Đang lưu…";
    message(errorTarget, "");
    try {
      const { data } = await request(path, { method, body: JSON.stringify(body) });
      dialog.close();
      onSuccess(data);
    } catch (error) {
      if (dialog === edit && error.code === "CATEGORY_NAME_DUPLICATE") setNameError(error.message);
      else message(errorTarget, error.message);
    } finally {
      controls.forEach((control) => { control.disabled = false; });
      button.textContent = label;
      if (dialog.open && !find("error").hidden) nameInput.focus();
      saving = false;
    }
  }

  search.addEventListener("input", () => { if (ready) render(); });
  root.querySelector(".category-search").addEventListener("submit", (event) => {
    event.preventDefault();
    if (ready) render();
  });
  status.addEventListener("change", () => { if (ready) { setStatus(status.value); render(); } });
  root.querySelector(".category-mobile-filters").addEventListener("change", (event) => {
    setStatus(event.target.value);
    if (ready) render();
  });
  find("reset").addEventListener("click", () => {
    if (ready) resetFilters();
  });
  emptyAction.addEventListener("click", () => { if (ready) resetFilters(); else load(); });
  add.addEventListener("click", () => showForm());

  rows.addEventListener("click", (event) => {
    const action = event.target.closest("[data-category-action]");
    if (!action) return;
    const category = categories.find(({ code }) => code === action.closest("tr").dataset.code);
    const menu = action.closest("details");
    if (menu) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
    const type = action.dataset.categoryAction;
    if (type === "edit") showForm(category);
    else if (type === "status") showConfirmation(category);
    else showDetail(category);
  });

  for (const dialog of [detail, edit, confirm]) {
    for (const button of dialog.querySelectorAll("[data-category-close]")) {
      button.addEventListener("click", () => dialog.close());
    }
    dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
  }
  detail.addEventListener("close", () => {
    if (!detail.open) detailRequest?.abort();
  });
  find("products").addEventListener("click", (event) => {
    if (event.target.closest("a")) detail.close();
  });
  find("detail-edit").addEventListener("click", () => showForm(currentCategory));
  find("detail-toggle").addEventListener("click", () => showConfirmation(currentCategory));
  const confirmSubmit = find("confirm-submit");
  confirmSubmit.addEventListener("click", () => {
    const active = !currentCategory.is_active;
    submit(confirm, confirmSubmit, resource + "/" + currentCategory.code + "/status", "PATCH",
      { is_active: active, updated_at: currentCategory.updated_at },
      (data) => recordChange(data, active ? "Đã bật hoạt động danh mục." : "Đã ngừng hoạt động danh mục."),
      "confirm-error");
  });

  nameInput.addEventListener("input", () => setNameError(""));
  edit.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.normalize("NFC").trim().replace(/\s+/g, " ");
    if (name.length < 3) {
      setNameError(name ? "Tên danh mục phải có ít nhất 3 ký tự." : "Nhập tên danh mục.");
      nameInput.focus();
      return;
    }
    const existing = currentCategory;
    if (existing?.name === name) {
      edit.close();
      focusCategory(existing);
      return;
    }
    const body = existing ? { name, updated_at: existing.updated_at } : {
      name,
      description: find("create-description").value.trim(),
      is_active: find("create-status").value === "active",
      request_id: requestId,
    };
    submit(edit, find("form-submit"), existing ? resource + "/" + existing.code : resource,
      existing ? "PATCH" : "POST", body, (data) => {
        if (!existing) {
          search.value = "";
          setStatus("all");
        }
        recordChange(data, existing ? "Đã đổi tên danh mục." : "Đã thêm danh mục.");
      }, "save-error");
  });

  root.addEventListener("admin:pagechange", load);
  if (!root.hidden) load();
}

const root = typeof document === "undefined" ? null : document.querySelector(".admin-categories");
if (root) mountAdminCategories(root);
