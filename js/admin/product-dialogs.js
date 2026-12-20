// Tiện ích ảnh catalog, nhãn trạng thái, gallery, dialog xem nhanh và xác nhận thao tác sản phẩm.
// catalogImageUrl: kiểm tra URL ảnh trước khi sử dụng.
export function catalogImageUrl(path, base) {
  if (!path) return null;
  const url = URL.parse(path, base);
  if (!url || url.username || url.password) return null;
  const local = url.origin === new URL(base).origin
    && (url.pathname.startsWith("/images/") || /^\/api\/products\/media\/[0-9a-f]{64}\.(jpeg|png|webp)$/.test(url.pathname));
  return local || url.protocol === "https:" ? url.href : null;
}

// productStatus: đổi cờ dữ liệu thành nhãn trạng thái.
export function productStatus(active, draft, removed) {
  if (removed) return "Đã xóa";
  if (active) return "Đang kinh doanh";
  return draft ? "Bản nháp" : "Ngừng kinh doanh";
}

// setProductCategoryOptions: xử lý một bước riêng của module giao diện.
export function setProductCategoryOptions(select, categories) {
  const selected = select.value;
  const placeholder = [...select.options].find(({ value }) => !value);
  select.replaceChildren(...(placeholder ? [placeholder] : []));
  for (const [value, label] of categories) {
    if (!value) continue;
    const option = select.ownerDocument.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  }
  if ([...select.options].some(({ value }) => value === selected)) select.value = selected;
}

// renderProductGallery: dựng ảnh chính và thumbnail, xử lý ảnh tải lỗi.
export function renderProductGallery(product, { hero, noImage, thumbs }) {
  const document = hero.ownerDocument;
  const urls = [...new Set([product.image_path, ...product.images.map((image) => image.image_path)]
    .map((path) => catalogImageUrl(path, document.baseURI)).filter(Boolean))];
  const available = new Set(urls);
  const buttons = [];

// showImage: xử lý một bước riêng của module giao diện.
  function showImage(url) {
    hero.hidden = !url;
    noImage.hidden = Boolean(url);
    hero.onerror = null;
    if (!url) {
      hero.removeAttribute("src");
    } else {
      hero.onerror = () => discardImage(url);
      hero.src = url;
      hero.alt = product.name;
    }
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.url === url));
  }

// discardImage: xử lý một bước riêng của module giao diện.
  function discardImage(url) {
    if (!available.delete(url)) return;
    const button = buttons.find((item) => item.dataset.url === url);
    if (button) button.hidden = true;
    thumbs.hidden = available.size < 2;
    if (hero.getAttribute("src") === url) showImage(available.values().next().value);
  }

  thumbs.replaceChildren();
  for (const [index, url] of urls.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.url = url;
    button.setAttribute("aria-label", `Xem ảnh ${index + 1}`);
    button.addEventListener("click", () => showImage(url));
    const image = document.createElement("img");
    image.alt = "";
    image.addEventListener("error", () => discardImage(url), { once: true });
    image.src = url;
    button.append(image);
    buttons.push(button);
    thumbs.append(button);
  }
  thumbs.hidden = urls.length < 2;
  showImage(urls[0]);
}

const confirmation = {
  pause: {
    title: "Ngừng kinh doanh sản phẩm?",
    copy: "sẽ được ẩn khỏi cửa hàng. Các đơn đã đặt vẫn được giữ lại.",
    button: "Xác nhận ngừng",
  },
  remove: {
    title: "Xóa sản phẩm khỏi danh mục?",
    copy: "sẽ được đưa vào mục Đã xóa. Các đơn đã đặt vẫn được giữ lại.",
    button: "Xóa sản phẩm",
  },
  restore: {
    title: "Khôi phục sản phẩm?",
    copy: "sẽ trở lại danh sách với trạng thái chưa mở bán.",
    button: "Khôi phục",
  },
};

// mountProductDialogs: gắn và quản lý dialog xem nhanh/xác nhận.
export function mountProductDialogs(root, { request, categories, currency, onArchive, onRemoval }) {
  const document = root.ownerDocument;
  const find = (name) => root.querySelector(`[data-product-${name}]`);
  const quick = find("quick");
  const title = find("quick-title");
  const body = find("quick-body");
  const closeQuick = quick.querySelector("header button");
  const loading = find("quick-loading");
  const content = find("quick-content");
  const errorBlock = find("quick-error");
  const retry = find("quick-retry");
  const stop = find("quick-stop");
  const detail = find("quick-link");
  const quickEdit = find("quick-edit");
  const hero = find("hero");
  const noImage = find("no-image");
  const thumbs = find("thumbs");
  const confirm = find("confirm");
  const cancel = find("confirm-cancel");
  const submit = find("confirm-submit");
  const confirmError = find("confirm-error");
  let selected;
  let readRequest;
  let trigger;
  let operation;
  let pendingArchive = false;

// renderProduct: xử lý một bước riêng của module giao diện.
  function renderProduct(product) {
    title.textContent = product.name;
    find("quick-code").textContent = `SP${product.product_id}`;
    const status = find("quick-status");
    status.textContent = productStatus(product.is_active, product.is_draft, product.is_removed);
    status.dataset.active = String(product.is_active);
    find("quick-category").textContent = product.category_name || categories.get(product.category_code) || product.category_code;
    find("quick-price").textContent = currency.format(product.base_price);
    const warning = find("selling-warning");
    warning.hidden = product.is_active;
    warning.textContent = product.is_removed ? "Sản phẩm đang ở mục Đã xóa."
      : product.is_draft
      ? "Sản phẩm đang là bản nháp và chưa hiển thị ở cửa hàng."
      : "Sản phẩm đã ngừng kinh doanh. Khách hàng không thể đặt mua sản phẩm này.";
    const description = find("quick-description");
    description.querySelector("p").textContent = product.description;
    description.hidden = !product.description;
    const components = find("quick-components");
    components.querySelector("ul").replaceChildren(...product.components.map((component) => {
      const item = document.createElement("li");
      item.textContent = component.name;
      if (component.physical_size) item.textContent += ` · ${component.physical_size}`;
      return item;
    }));
    components.hidden = !product.components.length;
    renderProductGallery(product, { hero, noImage, thumbs });
    content.hidden = false;
    stop.hidden = !product.is_active;
    detail.href = `#products/${product.product_id}`;
    detail.hidden = false;
    quickEdit.href = `#products/${product.product_id}/edit`;
    quickEdit.hidden = product.is_removed;
  }

// loadQuick: tải thông tin mới nhất và xử lý lỗi request.
  async function loadQuick() {
    readRequest?.abort();
    const current = new AbortController();
    readRequest = current;
    const id = selected.product_id;
    body.setAttribute("aria-busy", "true");
    loading.hidden = false;
    errorBlock.hidden = content.hidden = stop.hidden = detail.hidden = quickEdit.hidden = true;
    try {
      const { data } = await request(`admin/products/${id}/quick-view`, { cache: "no-store", signal: current.signal });
      if (current.signal.aborted || !quick.open) return;
      selected = data;
      renderProduct(data);
    } catch (error) {
      if (current.signal.aborted || !quick.open) return;
      find("quick-error-text").textContent = error.status === 404
        ? "Sản phẩm này không còn trong danh mục."
        : error.status === 401 || error.status === 403
          ? "Không có quyền xem sản phẩm. Vui lòng kiểm tra phiên đăng nhập."
          : "Chưa tải được thông tin sản phẩm. Vui lòng thử lại.";
      retry.hidden = [401, 403, 404].includes(error.status);
      errorBlock.hidden = false;
    } finally {
      if (readRequest === current) {
        loading.hidden = true;
        body.setAttribute("aria-busy", "false");
      }
    }
  }

// open: xử lý một bước riêng của module giao diện.
  function open(row, opener) {
    selected = row;
    trigger = opener;
    title.textContent = row.name;
    quick.showModal();
    closeQuick.focus();
    loadQuick();
  }

  for (const button of quick.querySelectorAll("[data-product-quick-close]")) {
    button.addEventListener("click", () => quick.close());
  }
  quick.addEventListener("close", () => {
    if (quick.open) return;
    readRequest?.abort();
    if (trigger?.isConnected && !root.closest("[data-admin-panel]").hidden) trigger.focus();
  });
  retry.addEventListener("click", () => { closeQuick.focus(); loadQuick(); });
  detail.addEventListener("click", () => quick.close());
  quickEdit.addEventListener("click", () => quick.close());
// confirmChange: xử lý một bước riêng của module giao diện.
  function confirmChange(product, next) {
    selected = product;
    operation = next;
    const copy = confirmation[next];
    find("confirm-title").textContent = copy.title;
    find("confirm-name").textContent = `${product.name} (SP${product.product_id})`;
    find("confirm-copy").textContent = copy.copy;
    submit.textContent = copy.button;
    confirmError.hidden = true;
    confirm.showModal();
    cancel.focus();
  }
  stop.addEventListener("click", () => confirmChange(selected, "pause"));
  cancel.addEventListener("click", () => confirm.close());
  confirm.addEventListener("cancel", (event) => {
    if (pendingArchive) event.preventDefault();
  });
  confirm.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pendingArchive) return;
    pendingArchive = true;
    const { product_id: id, name } = selected;
    const action = operation;
    submit.disabled = cancel.disabled = true;
    submit.textContent = "Đang cập nhật…";
    confirmError.hidden = true;
    try {
      const pause = action === "pause";
      const remove = action === "remove";
      const resource = `admin/products/${id}/${pause ? "archive" : "removal"}`;
      const options = pause ? { method: "PATCH" } : { method: "PATCH", body: JSON.stringify({ remove }) };
      const { data } = await request(resource, options);
      if (data?.product_id !== id || (pause ? data.is_active !== false : data.is_removed !== remove)) {
        throw new Error("Invalid visibility result");
      }
      confirm.close();
      if (quick.open) quick.close();
      if (pause) onArchive({ id, name, changed: data.changed });
      else onRemoval({ name, removed: remove });
    } catch (error) {
      confirmError.textContent = error.status === 405 ? "Bản xem trước chỉ đọc."
        : error.status === 401 || error.status === 403 ? "Không có quyền cập nhật. Vui lòng kiểm tra phiên đăng nhập."
          : "Chưa xác nhận được kết quả cập nhật. Vui lòng thử lại.";
      confirmError.hidden = false;
    } finally {
      pendingArchive = submit.disabled = cancel.disabled = false;
      submit.textContent = confirmation[action].button;
    }
  });

// close: xử lý một bước riêng của module giao diện.
  function close() {
    readRequest?.abort();
    if (confirm.open && !pendingArchive) confirm.close();
    if (quick.open && !pendingArchive) quick.close();
  }

  return { open, close, confirmChange };
}

// mountProductCreate: xử lý một bước riêng của module giao diện.
export function mountProductCreate(root, { request, categories, onCreate }) {
  const document = root.ownerDocument;
  const dialog = root.querySelector("[data-product-create]");
  const form = dialog.querySelector("form");
  const errorMessage = form.querySelector("[data-product-create-error]");
  const closeButtons = [...form.querySelectorAll("[data-product-create-close]")];
  const submit = form.querySelector('[type="submit"]');
  let requestId;
  let saving = false;

// open: xử lý một bước riêng của module giao diện.
  function open() {
    setProductCategoryOptions(form.elements.category_code, categories);
    form.reset();
    errorMessage.hidden = true;
    requestId = document.defaultView.crypto.randomUUID();
    dialog.showModal();
    form.elements.name.focus();
  }

// close: xử lý một bước riêng của module giao diện.
  function close() {
    if (dialog.open && !saving) dialog.close();
  }

  for (const button of closeButtons) button.addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (saving) return;
    const { name, category_code, base_price, description, images } = form.elements;
    const fields = {
      request_id: requestId,
      name: name.value,
      category_code: category_code.value,
      base_price: base_price.value,
      description: description.value,
      images: images.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
    };
    errorMessage.hidden = true;
    saving = submit.disabled = true;
    for (const button of closeButtons) button.disabled = true;
    submit.textContent = "Đang lưu…";
    try {
      const { data } = await request("admin/products", { method: "POST", body: JSON.stringify(fields) });
      if (!Number.isSafeInteger(data?.product_id)) throw new Error("Invalid product ID");
      dialog.close();
      onCreate(data);
    } catch (error) {
      if (error.status === 405) {
        errorMessage.textContent = "Bản xem trước chỉ đọc. Đăng nhập Admin trên bản chạy với SQL để lưu bản nháp.";
      } else {
        errorMessage.textContent = [400, 401, 403, 409].includes(error.status)
          ? error.message : "Chưa xác nhận được kết quả lưu. Vui lòng thử lại.";
      }
      errorMessage.hidden = false;
    } finally {
      saving = submit.disabled = false;
      for (const button of closeButtons) button.disabled = false;
      submit.textContent = "Lưu bản nháp";
    }
  });

  return { open, close };
}
