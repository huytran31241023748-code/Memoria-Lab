// Giao diện đọc/chỉnh sửa sản phẩm Admin, quản lý ảnh, preset thành phần, xác nhận dữ liệu và lưu qua API.
import { catalogImageUrl, productStatus, renderProductGallery, setProductCategoryOptions } from "./product-dialogs.js";

const layouts = [
  ["single-frame", "Một ảnh · 10 × 15 cm", "single", "10x15cm"],
  ["single-card", "Một ảnh · A5", "single", "A5"],
  ["strip-3", "Dải 3 ảnh · 5 × 15 cm", "strip-3", "5x15cm"],
  ["strip-4", "Dải 4 ảnh · 5 × 15 cm", "strip-4", "5x15cm"],
  ["postcard", "Lưới 4 ảnh · 10 × 15 cm", "grid-2", "10x15cm"],
  ["scrapbook", "Scrapbook 3 ảnh · A5", "stack-3", "A5"],
];
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const imageLimit = 3 * 1024 * 1024;

// imageCount: xử lý một bước riêng của module giao diện.
function imageCount(component) {
  const { min_photos: min, max_photos: max } = component;
  return min === max ? `${min} ảnh` : `${min}–${max} ảnh`;
}

// mountProductDetail: xử lý một bước riêng của module giao diện.
export function mountProductDetail(root, { request, categories, currency, timestamp, confirmChange }) {
  const document = root.ownerDocument;
  const view = document.defaultView;
  const find = (name) => root.querySelector(`[data-detail-${name}]`);
  const form = find("form");
  const fieldsArea = form.querySelector(".admin-product-detail-grid");
  const title = root.querySelector("h1");
  const submit = form.querySelector('button[type="submit"]');
  const saveError = find("save-error");
  const imageError = find("image-error");
  const dropzone = find("dropzone");
  const fileInput = find("file-input");
  const imageLink = find("image-link");
  const componentList = find("edit-components");
  let screen;
  let saved;

// element: xử lý một bước riêng của module giao diện.
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

// renderRead: hiển thị dữ liệu sản phẩm ở chế độ chỉ đọc.
  function renderRead(product) {
    renderProductGallery(product, { hero: find("hero"), noImage: find("no-image"), thumbs: find("thumbs") });
    find("fact-code").textContent = `SP${product.product_id}`;
    find("name").textContent = product.name;
    find("category").textContent = product.category_name || categories.get(product.category_code) || product.category_code;
    find("price").textContent = currency.format(product.base_price);
    const status = find("status");
    status.textContent = productStatus(product.is_active, product.is_draft, product.is_removed);
    status.dataset.active = String(product.is_active);
    const date = product.updated_at ? new Date(product.updated_at) : null;
    find("updated").textContent = date && Number.isFinite(date.getTime()) ? timestamp.format(date) : "Chưa có mốc cập nhật";
    find("component-count").textContent = `${product.components.length} mục`;
    find("no-components").hidden = Boolean(product.components.length);
    find("components").replaceChildren(...product.components.map((component) => {
      const row = element("li", undefined, "admin-product-detail-component");
      const text = element("div");
      text.append(element("strong", component.name), element("span", `${component.physical_size} · ${imageCount(component)}`));
      row.append(text);
      if (component.has_qr) row.append(element("span", "Có QR", "admin-products-category-label"));
      return row;
    }));
    find("description").textContent = product.description || "Chưa có mô tả.";
    find("stop").hidden = !product.is_active;
    find("remove").hidden = product.is_removed;
    find("restore").hidden = !product.is_removed;
    find("edit").hidden = product.is_removed;
    find("actions").hidden = find("read").hidden = false;
  }

// showImageError: xử lý một bước riêng của module giao diện.
  function showImageError(message = "") {
    imageError.textContent = message;
    imageError.hidden = !message;
  }

// action: xử lý một bước riêng của module giao diện.
  function action(text, handler, label) {
    const button = element("button", text, "admin-products-button");
    button.type = "button";
    if (label) button.setAttribute("aria-label", label);
    button.addEventListener("click", handler);
    return button;
  }

// discardPhoto: xử lý một bước riêng của module giao diện.
  function discardPhoto(photo) {
    if (photo.preview) view.URL.revokeObjectURL(photo.preview);
  }

// renderImages: xử lý một bước riêng của module giao diện.
  function renderImages(editing) {
    const { photos } = editing;
    find("image-count").textContent = `${photos.length}/5 ảnh`;
    const list = find("image-list");
    list.replaceChildren(...photos.map((photo, index) => {
      const card = element("div", undefined, "admin-product-detail-image");
      const frame = element("div");
      const image = element("img");
      image.alt = `Ảnh sản phẩm ${index + 1}`;
      image.src = photo.preview || catalogImageUrl(photo.path, document.baseURI) || "";
      image.addEventListener("error", () => { frame.replaceChildren(element("span", "Ảnh chưa tải được")); });
      frame.append(image);
      const row = element("div", undefined, "admin-product-detail-image-actions");
      if (index === 0) {
        row.append(element("span", "Ảnh chính", "admin-products-category-label"));
      } else {
        row.append(action("Làm ảnh chính", () => {
          photos.unshift(photos.splice(index, 1)[0]);
          renderImages(editing);
          fileInput.focus();
        }, `Dùng ảnh ${index + 1} làm ảnh chính`));
      }
      row.append(action("×", () => {
        discardPhoto(photos.splice(index, 1)[0]);
        showImageError();
        renderImages(editing);
        fileInput.focus();
      }, `Bỏ ảnh ${index + 1}`));
      card.append(frame, row);
      return card;
    }));
  }

// addFiles: kiểm tra ảnh trước khi tạo bản xem trước cục bộ.
  function addFiles(files) {
    const editing = screen?.editing;
    if (!editing || editing.saving || !files.length) return;
    if (files.some((file) => !imageTypes.has(file.type) || !file.size || file.size > imageLimit)) {
      showImageError("Chọn ảnh JPEG, PNG hoặc WebP có dung lượng tối đa 3 MiB.");
      return;
    }
    if (editing.photos.length + files.length > 5) {
      showImageError("Chỉ có thể thêm tối đa 5 ảnh.");
      return;
    }
    editing.photos.push(...files.map((file) => ({ file, preview: view.URL.createObjectURL(file) })));
    showImageError();
    renderImages(editing);
  }

// addImageLink: xử lý một bước riêng của module giao diện.
  function addImageLink() {
    const editing = screen?.editing;
    const path = imageLink.value.trim().replace(/^\/(?=images\/)/, "");
    if (!editing || editing.saving || !path) return;
    if (!catalogImageUrl(path, document.baseURI)) {
      showImageError("Dùng đường dẫn trong thư mục images hoặc URL HTTPS công khai.");
      return;
    }
    if (editing.photos.length >= 5 || editing.photos.some((item) => item.path === path)) {
      showImageError("Ảnh bị trùng hoặc đã đủ 5 ảnh.");
      return;
    }
    editing.photos.push({ path });
    imageLink.value = "";
    showImageError();
    renderImages(editing);
  }

// renderEditComponents: dựng các trường chỉnh sửa thành phần theo loại sản phẩm.
  function renderEditComponents(editing) {
    componentList.replaceChildren(...editing.components.map((item, index) => {
      const row = element("div", undefined, "admin-product-detail-component-editor");
      const name = element("input");
      name.required = true;
      name.maxLength = 200;
      name.placeholder = `Tên thành phần ${index + 1}`;
      name.setAttribute("aria-label", name.placeholder);
      name.value = item.name;
      name.addEventListener("input", () => { item.name = name.value; });
      row.append(name);
      if (editing.hasStudio) {
        row.append(element("small", `${item.physical_size} · ${imageCount(item)}${item.has_qr ? " · Có QR" : ""}`));
      } else {
        const preset = element("select");
        preset.setAttribute("aria-label", `Bố cục thành phần ${index + 1}`);
        for (const [value, label] of layouts) {
          const option = element("option", label);
          option.value = value;
          preset.append(option);
        }
        preset.value = item.preset;
        preset.addEventListener("change", () => { item.preset = preset.value; });
        row.append(preset, action("×", () => {
          editing.components.splice(index, 1);
          renderEditComponents(editing);
          (componentList.querySelector("input") || find("add-component")).focus();
        }, `Bỏ thành phần ${index + 1}`));
      }
      return row;
    }));
    const add = find("add-component");
    add.hidden = editing.hasStudio;
    add.disabled = editing.components.length >= 2;
  }

// renderEdit: xử lý một bước riêng của module giao diện.
  function renderEdit(state, product) {
    const knownPaths = [...new Set(product.images.map((image) => image.image_path))];
    const hasStudio = product.product_id >= 1 && product.product_id <= 8;
    const editing = {
      product, hasStudio, knownPaths, photos: knownPaths.map((path) => ({ path })),
      components: product.components.map((component) => ({
        ...component,
        preset: layouts.find((item) => item[2] === component.layout && item[3] === component.physical_size)?.[0] || layouts[0][0],
      })),
      saving: false,
    };
    state.editing = editing;
    setProductCategoryOptions(form.elements.category_code,
      product.categories?.map(({ code, name }) => [code, name]) ?? categories);
    form.reset();
    form.elements.name.value = product.name;
    form.elements.category_code.value = product.category_code;
    form.elements.base_price.value = product.base_price;
    form.elements.description.value = product.description;
    form.elements.is_active.value = String(product.is_active);
    form.querySelector('[name="is_active"][value="true"]').disabled = !hasStudio;
    find("component-hint").hidden = !hasStudio;
    find("draft-hint").hidden = hasStudio;
    find("cancel").href = `#products/${product.product_id}`;
    fieldsArea.inert = false;
    submit.disabled = false;
    submit.textContent = "Lưu thay đổi";
    saveError.hidden = true;
    showImageError();
    renderImages(editing);
    renderEditComponents(editing);
    form.hidden = false;
  }

// load: gửi request và cập nhật trạng thái tải/kết quả.
  async function load(id, editing) {
    close();
    root.hidden = false;
    const current = { id, isEdit: editing, request: new AbortController() };
    screen = current;
    title.textContent = editing ? "Chỉnh sửa sản phẩm" : "Chi tiết sản phẩm";
    find("back").href = editing && id ? `#products/${id}` : "#products";
    find("back").textContent = editing && id ? "Quay lại chi tiết" : "Quay lại danh sách";
    find("error").hidden = find("read").hidden = find("actions").hidden = find("code").hidden = form.hidden = find("notice").hidden = true;
    find("loading").hidden = false;
    root.setAttribute("aria-busy", "true");
    try {
      if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
        throw Object.assign(new Error("Mã sản phẩm không hợp lệ."), { status: 400 });
      }
      const { data } = await request(`admin/products/${id}`, { signal: current.request.signal, cache: "no-store" });
      if (screen !== current) return;
      current.product = data;
      title.textContent = data.name;
      const code = find("code");
      code.textContent = `SP${id}`;
      code.hidden = false;
      find("edit").href = `#products/${id}/edit`;
      if (editing) {
        if (data.is_removed) {
          view.location.replace(`#products/${id}`);
          return;
        }
        renderEdit(current, data);
      } else {
        renderRead(data);
        if (saved === id) {
          find("notice").textContent = "Đã lưu thay đổi sản phẩm.";
          find("notice").hidden = false;
          saved = undefined;
        }
      }
    } catch (error) {
      if (screen !== current || current.request.signal.aborted) return;
      find("error-text").textContent = [400, 401, 403, 404].includes(error.status)
        ? error.message : "Chưa tải được thông tin sản phẩm. Vui lòng thử lại.";
      find("retry").hidden = [400, 401, 403, 404].includes(error.status);
      find("error").hidden = false;
    } finally {
      if (screen === current) {
        find("loading").hidden = true;
        root.setAttribute("aria-busy", "false");
      }
    }
  }

// close: xử lý một bước riêng của module giao diện.
  function close() {
    screen?.request.abort();
    screen?.editing?.photos.forEach(discardPhoto);
    screen = undefined;
    root.hidden = true;
  }

// saveFields: xử lý một bước riêng của module giao diện.
  function saveFields(editing) {
    const version = editing.product.updated_at ? new Date(editing.product.updated_at).toISOString() : null;
    const fields = {
      name: form.elements.name.value, category_code: form.elements.category_code.value,
      base_price: form.elements.base_price.value, description: form.elements.description.value,
      is_active: form.elements.is_active.value === "true", updated_at: version,
    };
    const paths = editing.photos.map(({ path }) => path);
    if (JSON.stringify(paths) !== JSON.stringify(editing.knownPaths)) fields.images = paths;
    const changed = editing.components.length !== editing.product.components.length
      || editing.components.some((item, index) => {
        const previous = editing.product.components[index];
        const layout = layouts.find(([preset]) => preset === item.preset);
        return previous?.name !== item.name
          || (!editing.hasStudio && (previous?.layout !== layout?.[2] || previous?.physical_size !== layout?.[3]));
      });
    if (changed) {
      fields.components = editing.components.map((item) => editing.hasStudio
        ? { component_no: item.component_no, name: item.name }
        : { name: item.name, preset: item.preset });
    }
    return fields;
  }

  // Kiểm tra dữ liệu biểu mẫu trước khi ghi. Phản ánh lỗi về đúng trường và giữ phần đã nhập nếu yêu cầu thất bại.
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const current = screen;
    const editing = current?.editing;
    if (!editing || editing.saving) return;
    editing.saving = submit.disabled = true;
    fieldsArea.inert = true;
    saveError.hidden = true;
    submit.textContent = "Đang lưu…";
    try {
      for (const photo of editing.photos) {
        if (!photo.file) continue;
        const { data } = await request(`admin/products/${current.id}/images`, {
          method: "POST", body: photo.file, headers: { "Content-Type": photo.file.type },
        });
        if (!data?.image_path) throw new Error("Ảnh chưa lưu được.");
        photo.path = data.image_path;
        photo.file = undefined;
      }
      if (screen !== current) return;
      const { data } = await request(`admin/products/${current.id}`, {
        method: "PUT", body: JSON.stringify(saveFields(editing)),
      });
      if (data?.product_id !== current.id) throw new Error("Máy chủ trả về sản phẩm không hợp lệ.");
      if (screen === current) {
        saved = current.id;
        view.location.hash = `products/${current.id}`;
      }
    } catch (error) {
      if (screen !== current) return;
      saveError.textContent = error.status === 405
        ? "Bản xem trước chỉ đọc. Đăng nhập Admin trên bản chạy với SQL và R2 để lưu thay đổi."
        : error.message || "Chưa lưu được thay đổi. Vui lòng thử lại.";
      saveError.hidden = false;
      saveError.scrollIntoView?.({ block: "nearest" });
    } finally {
      if (screen === current) {
        editing.saving = submit.disabled = false;
        fieldsArea.inert = false;
        submit.textContent = "Lưu thay đổi";
      }
    }
  });
  fileInput.addEventListener("change", () => {
    addFiles([...fileInput.files]);
    fileInput.value = "";
  });
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.dataset.dragging = "true";
  });
  dropzone.addEventListener("dragleave", () => { delete dropzone.dataset.dragging; });
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    delete dropzone.dataset.dragging;
    addFiles([...event.dataTransfer.files]);
  });
  find("add-link").addEventListener("click", addImageLink);
  imageLink.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addImageLink();
    }
  });
  find("add-component").addEventListener("click", () => {
    const editing = screen?.editing;
    if (!editing || editing.saving || editing.hasStudio || editing.components.length >= 2) return;
    editing.components.push({ name: "", preset: layouts[0][0] });
    renderEditComponents(editing);
    componentList.querySelector(".admin-product-detail-component-editor:last-child input").focus();
  });
  for (const [button, operation] of [["stop", "pause"], ["remove", "remove"], ["restore", "restore"]]) {
    find(button).addEventListener("click", () => { if (screen?.product) confirmChange(screen.product, operation); });
  }
// refresh: đồng bộ mục tiêu hiệu ứng khi nội dung thay đổi.
  function refresh() { if (screen) load(screen.id, screen.isEdit); }
  find("retry").addEventListener("click", refresh);

  return { load, close, refresh };
}
