import { apiRequest } from "../core/api-client.js";
import { safeReturnPath } from "../account/navigation.js";
import { mountPublicMemoryEffects } from "./public-effects.js";
import { fillMemorySnow } from "./festive-effects.js";
import { frameMemoryImage, mountCurvedHeadings, mountEntryEffects } from "./presentation.js";

// Dùng mã chia sẻ cho người nhận. Dùng mã dòng đơn cho chủ đơn đã đăng nhập. Hai nhánh đọc hai API riêng.
export function mountMemoryView(document) {
  const view = document.defaultView;
  const get = name => document.getElementById(`memory-view-${name}`);
  const params = new URLSearchParams(view.location.search);
  const code = params.get("code");
  const orderItemId = params.get("order_item_id");
  const publicLink = Boolean(code);
  const resource = publicLink
    ? /^[A-Za-z0-9_-]{22,128}$/.test(code) && `memories/shared/${encodeURIComponent(code)}`
    : /^[1-9]\d{0,9}$/.test(orderItemId || "") && `memories/editor/${orderItemId}`;
  let ownerData;
  let sharingInProgress = false;

  function status(title, message, { loading = false, retry = false, login = false } = {}) {
    get("gate-title").textContent = title;
    get("gate-text").textContent = message;
    get("gate").querySelector(".memory-skeleton").hidden = !loading;
    get("retry").hidden = !retry;
    get("login").hidden = !login;
  }

  // Ảnh từ phản hồi chỉ được dùng khi cùng nguồn hoặc qua HTTPS.
  function imageUrl(value) {
    if (typeof value !== "string" || !value) return null;
    try {
      const url = new URL(value, view.location.href);
      return url.origin === view.location.origin || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }

  function renderSharing() {
    const active = ownerData.share_status === "active" && !ownerData.locked_reason;
    const locked = Boolean(ownerData.locked_reason && ownerData.locked_reason !== "owner");
    const shareUrl = imageUrl(ownerData.share_url);
    get("sharing").textContent = active ? "Đang chia sẻ" : ownerData.share_status === "disabled" ? "Đã tắt chia sẻ" : "Chưa chia sẻ";
    get("sharing").dataset.state = active ? "active" : "draft";
    get("share-url").value = shareUrl || "";
    get("share-url").hidden = !shareUrl;
    get("open-public").hidden = !active || !shareUrl;
    get("open-public").href = shareUrl || "memory.html";
    get("copy").hidden = !active || !shareUrl;
    get("toggle").textContent = active ? "Tắt chia sẻ" : "Bật chia sẻ";
    get("toggle").disabled = sharingInProgress || locked;
  }

  // Chỉ cập nhật trạng thái hiển thị khi API xác nhận kết quả. Giữ nguyên giao diện chủ đơn khi trạng thái chia sẻ thay đổi.
  async function changeSharing(disable) {
    if (sharingInProgress) return;
    sharingInProgress = true;
    renderSharing();
    const feedback = get("share-feedback");
    feedback.textContent = "Đang cập nhật chia sẻ…";
    try {
      const result = await apiRequest(`memories/${encodeURIComponent(ownerData.memory_id)}${disable ? "/disable" : ""}`, {
        method: disable ? "POST" : "PATCH",
        ...(disable ? {} : { body: JSON.stringify({ share_status: "active" }) }),
      });
      if (result?.data?.share_status !== (disable ? "disabled" : "active")) throw new Error("Chưa xác nhận được trạng thái chia sẻ.");
      ownerData = { ...ownerData, ...result.data };
      feedback.textContent = disable ? "Đã tắt chia sẻ." : "Đã bật chia sẻ.";
    } catch (error) {
      feedback.textContent = error.message || "Chưa cập nhật được chia sẻ.";
    } finally {
      sharingInProgress = false;
      renderSharing();
    }
  }

  // Dựng riêng phần người nhận và điều khiển chủ đơn trước khi đưa ảnh, thư và hiệu ứng vào màn xem.
  function render(data) {
    get("title").textContent = data.title;
    get("public-hero").hidden = !publicLink;
    document.title = `Memoria Lab | ${data.title}`;
    get("message").textContent = data.message || "";
    get("letter").hidden = !publicLink || !data.message;
    get("owner").hidden = publicLink;
    get("content-head").closest(".memory-view__intro").hidden = publicLink;
    if (!publicLink) {
      ownerData = data;
      get("story").classList.add("memory-view__story--owner");
      get("qr").hidden = false;
      get("content-head").hidden = false;
      get("owner-title").textContent = data.title;
      get("owner-message").textContent = data.message || "";
      get("owner-message").hidden = !data.message;
      get("order-code").textContent = data.order_code || "—";
      get("product").textContent = data.product_name || "Dải ảnh kèm QR";
      get("edit").href = `memory-edit.html?order_item_id=${orderItemId}`;
      const qrUrl = imageUrl(data.qr_image_url);
      if (qrUrl) {
        get("qr-image").hidden = false;
        get("qr-hint").hidden = true;
        get("qr-image").addEventListener("error", () => {
          get("qr-image").hidden = true;
          get("qr-hint").hidden = false;
        }, { once: true });
        get("qr-image").src = qrUrl;
      }
      renderSharing();
    }
    const photos = (data.photos || []).map(photo => imageUrl(photo.url)).filter(Boolean);
    if (photos[0]) {
      const cover = get(publicLink ? "public-image" : "cover");
      const coverArea = get(publicLink ? "public-cover" : "cover-frame");
      cover.addEventListener("error", () => {
        coverArea.hidden = true;
        get("discover").hidden = get("letter").hidden;
        get("discover").href = "#memory-view-letter";
      }, { once: true });
      coverArea.hidden = false;
      cover.src = photos[0];
    }
    if (publicLink) {
      get("story").classList.add("memory-view__story--public");
      get("discover").hidden = !photos.length && !data.message;
      get("discover").href = photos.length ? "#memory-view-public-cover" : "#memory-view-letter";
    }
    const cards = (publicLink ? photos : photos.slice(1)).map((url, index) => {
      const button = document.createElement("button");
      button.className = "memory-view__photo";
      button.type = "button";
      const photoNumber = index + (publicLink ? 1 : 2);
      button.setAttribute("aria-label", `Xem ảnh kỷ niệm ${photoNumber}`);
      const image = document.createElement("img");
      image.src = url;
      image.loading = "lazy";
      image.alt = `Ảnh kỷ niệm ${photoNumber}`;
      image.addEventListener("error", () => { button.hidden = true; }, { once: true });
      if (publicLink) button.classList.add("memory-public__photo-frame");
      button.append(frameMemoryImage(image));
      button.addEventListener("click", () => {
        get("zoom").src = url;
        get("zoom").alt = image.alt;
        get("dialog").showModal();
      });
      return button;
    });
    get("photos").replaceChildren(...cards);
    get("gallery-heading").textContent = publicLink ? "Những khoảnh khắc nhỏ, những dấu ấn lớn" : "Album ảnh chia sẻ";
    get("gallery").hidden = cards.length === 0;
    get("gate").hidden = true;
    get("story").hidden = false;
    if (publicLink) {
      mountPublicMemoryEffects({ view, get });
    } else {
      mountCurvedHeadings(view, [get("owner-heading"), get("owner-title"), get("qr-heading"), get("gallery-heading")]);
      mountEntryEffects(view, get("story").querySelectorAll(".memory-workspace__ornaments [data-memory-ornament], .memory-workspace__accent"));
      const snow = get("owner-snow");
      fillMemorySnow(snow, 44);
      snow.hidden = false;
    }
  }

  // Chỉ báo cần đăng nhập ở nhánh chủ đơn. Liên kết công khai bị tắt, hết hạn hoặc không tồn tại hiển thị trạng thái không khả dụng.
  async function load() {
    const unavailable = () => status("Trang kỷ niệm không khả dụng", "Chủ trang có thể chưa chia sẻ nội dung hoặc liên kết đã được tắt.");
    if (!resource) return unavailable();
    status("Đang mở trang kỷ niệm", "Đang tải nội dung…", { loading: true });
    try {
      const { data } = await apiRequest(resource, { cache: "no-store" });
      if (!data?.title) return unavailable();
      render(data);
    } catch (error) {
      if (!publicLink && error.status === 401) {
        const next = safeReturnPath(view.location.pathname + view.location.search, view.location.href);
        get("login").href = next ? `login.html?next=${encodeURIComponent(next)}` : "login.html";
        status("Bạn cần đăng nhập", "Đăng nhập tài khoản đã mua để xem nội dung riêng.", { login: true });
      } else if ([403, 404].includes(error.status)) {
        unavailable();
      } else {
        status("Chưa tải được trang", "Hãy kiểm tra kết nối và thử lại.", { retry: true });
      }
    }
  }
  get("retry").addEventListener("click", load);
  get("copy").addEventListener("click", async () => {
    try {
      await view.navigator.clipboard.writeText(get("share-url").value);
      get("share-feedback").textContent = "Đã sao chép liên kết.";
    } catch {
      get("share-url").focus();
      get("share-url").select();
      get("share-feedback").textContent = "Liên kết đã được chọn để bạn sao chép.";
    }
  });
  const disableDialog = get("disable-dialog");
  get("toggle").addEventListener("click", () => {
    if (ownerData.share_status === "active") {
      disableDialog.returnValue = "";
      disableDialog.showModal();
    } else void changeSharing(false);
  });
  disableDialog.addEventListener("close", () => {
    if (disableDialog.returnValue === "confirm") void changeSharing(true);
  });
  void load();
}
