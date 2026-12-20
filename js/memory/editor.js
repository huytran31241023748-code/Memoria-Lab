import { apiRequest } from "../core/api-client.js";
import { safeReturnPath } from "../account/navigation.js";
import { frameMemoryImage, mountCurvedHeadings, mountEntryEffects } from "./presentation.js";

const photoTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxPhotos = 10;
const maxPhotoBytes = 10_000_000;
const shareLabels = {
  draft: ["Chưa chia sẻ", "Người quét mã sẽ thấy thông báo trang chưa được chia sẻ."],
  active: ["Đang chia sẻ", "Người có liên kết có thể xem ảnh và lời nhắn của bạn."],
  disabled: ["Đã tắt chia sẻ", "Bạn có thể bật lại bằng cùng mã QR nếu đơn còn hợp lệ."],
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function safeUrl(value, protocols = ["https:", "http:"]) {
  if (!value) return "";
  try {
    const url = new URL(value, location.href);
    return protocols.includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

// Xin URL theo dòng đơn, tải thẳng lên kho tệp rồi gọi API hoàn tất để xác minh ảnh trước khi dùng.
async function uploadPhoto(photo, orderItemId) {
  const { file } = photo;
  const resource = `memories/editor/${orderItemId}/photos`;
  const { data } = await apiRequest(resource, {
    method: "POST",
    body: JSON.stringify({ purpose: "share_copy", mime_type: file.type, size_bytes: file.size }),
  });
  const response = await fetch(data.upload_url, {
    method: data.upload_method,
    headers: data.upload_headers,
    body: file,
  });
  if (!response.ok) throw new Error("Không tải được ảnh. Hãy thử lại.");
  const { data: verified } = await apiRequest(`${resource}/${encodeURIComponent(data.file_id)}/complete`, {
    method: "POST",
  });
  if (verified?.status !== "ready") throw new Error("Ảnh chưa được xác minh.");
  return verified.file_id;
}

export function editMemoryContent(form) {
  const view = document.defaultView;
  const get = name => document.getElementById(`memory-${name}`);
  const orderItemId = new URLSearchParams(location.search).get("order_item_id");
  const title = get("title");
  const message = get("message");
  const fileInput = get("files");
  const dialog = get("dialog");
  const photos = [];
  let record;
  let dirty = false;
  let busy = false;
  let toastTimer;
  let releaseHeroTitle;

  function setHeroTitle(label) {
    const heading = get("heading");
    if (heading.getAttribute("aria-label") === label) return;
    releaseHeroTitle?.();
    heading.textContent = label;
    releaseHeroTitle = mountCurvedHeadings(view, [heading]);
  }

  mountEntryEffects(view, form.closest("main").querySelectorAll("[data-memory-ornament]"));

  function isLocked() {
    return Boolean(record?.locked_reason && record.locked_reason !== "owner");
  }

  function toast(text) {
    const target = get("toast");
    clearTimeout(toastTimer);
    target.textContent = text;
    target.hidden = false;
    toastTimer = setTimeout(() => { target.hidden = true; }, 3800);
  }

  function status(name, text, error = false) {
    const target = get(name);
    target.textContent = text;
    target.dataset.error = String(error);
  }

  function gate(heading, text, { retry = false, login = false, loading = false } = {}) {
    get("gate-title").textContent = heading;
    get("gate-text").textContent = text;
    get("retry").hidden = !retry;
    get("login").hidden = !login;
    get("gate").querySelector(".memory-skeleton").hidden = !loading;
  }

  function showDialog(heading, ...nodes) {
    get("dialog-title").textContent = heading;
    get("dialog-body").replaceChildren(...nodes);
    dialog.showModal();
  }

  function image(src, alt, className) {
    const node = element("img", undefined, className);
    node.src = src;
    node.alt = alt;
    return node;
  }

  function photoButton(label, accessibleName, action, disabled = false, className = "memory-icon-button") {
    const node = element("button", label, className);
    node.type = "button";
    node.setAttribute("aria-label", accessibleName);
    node.disabled = disabled || busy;
    node.addEventListener("click", action);
    return node;
  }

  function change() {
    dirty = true;
    status("save-status", "Có thay đổi chưa lưu");
    renderControls();
  }

  function move(from, to, operation) {
    photos.splice(to, 0, photos.splice(from, 1)[0]);
    change();
    renderPhotos();
    const card = get("photos").children[to];
    (card.querySelector(`[data-operation="${operation}"]:not(:disabled)`) ||
      card.querySelector(".memory-photo__cover"))?.focus();
  }

  function renderPhotos() {
    const main = photos[0];
    const cover = get("cover-image");
    cover.hidden = !main;
    get("cover-empty").hidden = Boolean(main);
    if (main) cover.src = main.src;
    else cover.removeAttribute("src");
    get("photo-count").textContent = `${photos.length} / ${maxPhotos} ảnh`;
    get("empty-album").hidden = photos.length > 0;
    get("photos").replaceChildren(...photos.map((photo, index) => {
      const item = element("li", undefined, "memory-photo");
      const number = index + 1;
      const label = element("span", index === 0 ? "Ảnh chính" : `Ảnh ${number}`, "memory-photo__label");
      const tools = element("div", undefined, "memory-photo__tools");
      const earlier = photoButton("Lên", `Đưa ảnh ${number} lên trước`, () => move(index, index - 1, "earlier"), !index || isLocked());
      const later = photoButton("Xuống", `Đưa ảnh ${number} xuống sau`, () => move(index, index + 1, "later"), index === photos.length - 1 || isLocked());
      earlier.dataset.operation = "earlier";
      later.dataset.operation = "later";
      tools.append(earlier, later, photoButton("×", `Bỏ ảnh ${number}`, () => {
        if (photo.file) URL.revokeObjectURL(photo.src);
        photos.splice(index, 1);
        change();
        renderPhotos();
        get("add").focus();
      }, isLocked()));
      const coverAction = index
        ? photoButton("Đặt làm ảnh chính", `Đặt ảnh ${number} làm ảnh chính`, () => move(index, 0, "open"), isLocked(), "memory-photo__cover")
        : photoButton("Xem ảnh chính", "Xem ảnh chính", () => showDialog("Ảnh chính", image(photo.src, "Ảnh chính", "memory-dialog__photo")), false, "memory-photo__cover");
      if (!index) coverAction.dataset.operation = "open";
      item.append(frameMemoryImage(image(photo.src, `Ảnh kỷ niệm ${number}`)), label, tools, coverAction);
      return item;
    }));
  }

  function renderControls() {
    const share = shareLabels[record?.share_status] || shareLabels.draft;
    get("share-state").textContent = share[0];
    get("share-state").dataset.state = record?.share_status || "draft";
    const locked = isLocked();
    get("share-description").textContent = locked
      ? "Trang đã bị khóa theo trạng thái đơn hàng hoặc thời hạn chia sẻ."
      : (dirty || !record?.has_content) && record?.share_status !== "active"
        ? "Lưu nội dung trước khi bật chia sẻ."
        : share[1];
    get("save").disabled = !dirty || busy || locked;
    get("actions").dataset.sticky = String(dirty || busy);
    get("open-view").hidden = !record?.has_content || dirty || busy;
    get("add").disabled = busy || locked || photos.length >= maxPhotos;
    get("cover-empty").disabled = get("add").disabled;
    get("toggle").textContent = record?.share_status === "active" ? "Tắt chia sẻ" : "Bật chia sẻ";
    get("toggle").disabled = busy || locked || dirty || !record?.has_content;
    get("copy").disabled = record?.share_status !== "active" || !safeUrl(record?.share_url);
    get("qr").disabled = !safeUrl(record?.share_url);
    title.readOnly = busy || locked;
    message.readOnly = busy || locked;
  }

  // Kiểm tra mã dòng đơn trước khi gọi API mở trang kỷ niệm tương ứng.
  async function load() {
    if (!orderItemId || !/^[1-9]\d*$/.test(orderItemId) || !Number.isSafeInteger(Number(orderItemId))) {
      gate("Mở từ đơn đã thanh toán", "Vào Đơn hàng của tôi và chọn Tạo trang kỷ niệm trên đúng dòng sản phẩm.");
      return;
    }
    gate("Đang mở trang kỷ niệm", "Đang kiểm tra thông tin đơn hàng…", { loading: true });
    let data;
    try {
      ({ data } = await apiRequest(`memories/editor/${orderItemId}`));
      if (!data) throw new Error("Chưa nhận được dữ liệu trang kỷ niệm.");
    } catch (error) {
      if (error.status === 401) {
        const next = safeReturnPath(location.pathname + location.search, location.href);
        get("login").href = next ? `login.html?next=${encodeURIComponent(next)}` : "login.html";
        gate("Bạn cần đăng nhập", "Dùng tài khoản đã mua SP7 để mở trang kỷ niệm.", { login: true });
      } else if (error.status === 403) {
        gate("Bạn chưa thể mở trang này", "Chỉ chủ dòng sản phẩm đã thanh toán mới có quyền quản lý trang này.");
      } else {
        gate("Không mở được trang kỷ niệm", "Hãy kiểm tra kết nối hoặc mở lại từ đúng dòng sản phẩm trong đơn hàng.", { retry: true });
      }
      return;
    }
    record = data;
    get("open-view").href = `memory.html?order_item_id=${orderItemId}`;
    title.value = data.title || "";
    message.value = data.message || "";
    get("count").textContent = `${message.value.length} / 500`;
    for (const photo of data.photos || []) {
      const src = safeUrl(photo.url);
      if (src) photos.push({ id: photo.file_id, src });
    }
    setHeroTitle(data.has_content ? "Quản lý trang kỷ niệm" : "Tạo trang kỷ niệm");
    get("order-code").textContent = data.order_code || "";
    get("payment-label").textContent = data.demo ? "Đã thanh toán · Demo" : "Đã thanh toán";
    if (typeof data.account_order_url === "string" && /^\/account\.html(?:[?#]|$)/.test(data.account_order_url)) {
      document.querySelector(".memory-back").href = data.account_order_url;
    }
    get("order").hidden = false;
    get("gate").hidden = true;
    form.hidden = false;
    renderPhotos();
    renderControls();
  }

  async function save(event) {
    event.preventDefault();
    if (get("save").disabled) return;
    if (!title.value.trim()) {
      title.setCustomValidity("Nhập tiêu đề trang kỷ niệm.");
      title.reportValidity();
      return;
    }
    busy = true;
    get("save").textContent = "Đang lưu…";
    status("save-status", "Đang lưu nội dung…");
    renderControls();
    renderPhotos();
    try {
      // Dùng lại ID các ảnh đã lưu và chỉ tải lên ảnh mới để thao tác chỉnh sửa không tải lại album.
      for (const [index, photo] of photos.entries()) {
        if (photo.id) continue;
        status("save-status", `Đang tải và xác minh ảnh ${index + 1}/${photos.length}…`);
        photo.id = await uploadPhoto(photo, orderItemId);
      }
      const { data } = await apiRequest(record.has_content ? `memories/${record.memory_id}` : "memories", {
        method: record.has_content ? "PATCH" : "POST",
        body: JSON.stringify({
          order_item_id: Number(orderItemId),
          title: title.value.trim(),
          message: message.value.trim(),
          photos: photos.map((photo, index) => ({ file_id: photo.id, sort_no: index + 1 })),
        }),
      });
      if (!data?.has_content) throw new Error("Chưa xác nhận được kết quả lưu.");
      record = { ...record, ...data };
      dirty = false;
      setHeroTitle("Quản lý trang kỷ niệm");
      status("save-status", "Đã lưu nội dung");
      toast("Đã lưu nội dung kỷ niệm.");
    } catch (error) {
      status("save-status", error.message || "Chưa lưu được nội dung. Hãy thử lại.", true);
    } finally {
      busy = false;
      get("save").textContent = "Lưu nội dung";
      renderControls();
      renderPhotos();
    }
  }

  // Tắt chia sẻ dùng endpoint riêng. Bật chia sẻ cập nhật trạng thái của trang đã lưu.
  async function setSharing(disable) {
    busy = true;
    status("save-status", "Đang cập nhật chia sẻ…");
    renderControls();
    renderPhotos();
    try {
      const { data } = await apiRequest(`memories/${record.memory_id}${disable ? "/disable" : ""}`, {
        method: disable ? "POST" : "PATCH",
        ...(disable ? {} : { body: JSON.stringify({ share_status: "active" }) }),
      });
      if (data?.share_status !== (disable ? "disabled" : "active")) {
        throw new Error("Chưa xác nhận được trạng thái chia sẻ.");
      }
      record = { ...record, ...data };
      status("save-status", shareLabels[record.share_status][0]);
      toast(shareLabels[record.share_status][0]);
    } catch (error) {
      status("save-status", error.message || "Chưa cập nhật được chia sẻ.", true);
    } finally {
      busy = false;
      renderControls();
      renderPhotos();
    }
  }

  function showPreview() {
    const heading = element("h3", title.value.trim() || "Kỷ niệm của bạn");
    const story = element("p", message.value.trim() || "Chưa có lời nhắn.", "memory-preview__story");
    const album = element("div", undefined, "memory-preview__photos");
    album.append(...photos.slice(1).map((photo, index) => image(photo.src, `Ảnh album ${index + 1}`)));
    showDialog("Xem trước", heading, ...(photos.length ? [image(photos[0].src, "Ảnh chính", "memory-dialog__photo")] : []), story, album);
  }

  form.addEventListener("submit", save);
  title.addEventListener("input", () => {
    title.setCustomValidity("");
    change();
  });
  message.addEventListener("input", () => {
    get("count").textContent = `${message.value.length} / 500`;
    change();
  });
  get("retry").addEventListener("click", load);
  get("add").addEventListener("click", () => fileInput.click());
  get("cover-empty").addEventListener("click", () => {
    if (!get("add").disabled) fileInput.click();
  });
  fileInput.addEventListener("change", () => {
    const errors = new Set();
    let added = 0;
    for (const file of fileInput.files) {
      if (!photoTypes.has(file.type) || file.size < 1 || file.size > maxPhotoBytes) {
        errors.add("Chỉ nhận JPG, PNG hoặc WebP dung lượng tối đa 10 MB.");
      } else if (photos.length >= maxPhotos) {
        errors.add("Album đã đủ 10 ảnh.");
      } else {
        photos.push({ file, src: URL.createObjectURL(file) });
        added++;
      }
    }
    fileInput.value = "";
    if (added) {
      change();
      renderPhotos();
    }
    status("file-status", errors.size ? [...errors].join(" ") : added ? `Đã chọn ${added} ảnh. Ảnh được gửi khi bạn lưu.` : "", Boolean(errors.size));
  });
  get("preview").addEventListener("click", showPreview);
  get("qr").addEventListener("click", () => {
    const url = safeUrl(record.share_url);
    const qrUrl = safeUrl(record.qr_image_url);
    const link = element("p", url, "memory-dialog__url");
    const contents = qrUrl
      ? [image(qrUrl, "Mã QR của trang kỷ niệm", "memory-dialog__qr")]
      : [element("p", "Ảnh mã QR chưa sẵn sàng.", "memory-hint")];
    showDialog("Mã QR kỷ niệm", ...contents, link);
  });
  get("copy").addEventListener("click", async () => {
    const url = safeUrl(record.share_url);
    try {
      await navigator.clipboard.writeText(url);
      toast("Đã sao chép liên kết.");
    } catch {
      const input = element("input");
      input.type = "text";
      input.readOnly = true;
      input.value = url;
      input.setAttribute("aria-label", "Liên kết kỷ niệm");
      showDialog("Sao chép liên kết", input);
      input.select();
    }
  });
  get("toggle").addEventListener("click", () => {
    const disable = record.share_status === "active";
    if (!disable) {
      void setSharing(false);
      return;
    }
    const confirm = element("button", "Tắt chia sẻ", "memory-button");
    confirm.type = "button";
    confirm.addEventListener("click", () => {
      dialog.close();
      void setSharing(true);
    });
    showDialog("Tắt chia sẻ trang?", element("p", "Người quét mã sẽ không xem được nội dung. Mã QR trên bản in vẫn giữ nguyên."), confirm);
  });
  void load();
}
