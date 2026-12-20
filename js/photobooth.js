(function () {
  "use strict";

  // Danh mục sản phẩm quyết định số ô ảnh, nhãn hiển thị và trang dùng ảnh thay thế.
  const PRODUCTS = {
    1: { code: "SP1", name: "Photostrip 1×3 – Hàn Quốc", slots: 3, layout: "3 ảnh · Photostrip", detail: "product-detail.html?id=1" },
    2: { code: "SP2", name: "Photostrip 1×4 – Vintage", slots: 4, layout: "4 ảnh · Photostrip", detail: "product-detail-02.html" },
    3: { code: "SP3", name: "Postcard 2×2 – Y2K", slots: 4, layout: "4 ảnh · Thiệp & Postcard", detail: "product-detail-03.html" },
    5: { code: "SP5", name: "Thiệp kỷ niệm cá nhân hóa", slots: 1, layout: "1 ảnh · Thiệp & Postcard", detail: "product-detail-05.html" },
  };
  const STORAGE_KEY = "memoria_photobooth_captures";
  const params = new URLSearchParams(window.location.search);
  const requestedId = Number(params.get("productId"));
  const productId = PRODUCTS[requestedId] ? requestedId : 1;
  const product = PRODUCTS[productId];
  const frame = window.MemoriaStudioFrames.resolve(params.get("frame"));
  const flowQuery = new URLSearchParams({ productId, flow: "photobooth", frame: frame.id });
  const filterValues = { none: "none", warm: "sepia(.14) saturate(1.12) brightness(1.04)", vintage: "sepia(.28) saturate(.8) contrast(1.04)", bw: "grayscale(1)" };
  const canvasFilters = { none: "none", warm: "sepia(.14) saturate(1.12) brightness(1.04)", vintage: "sepia(.28) saturate(.8) contrast(1.04)", bw: "grayscale(1)" };
  // Khôi phục ảnh trong phiên; stream chỉ tồn tại khi camera đang được bật.
  let store = loadStore();
  let stream = null;
  let cameraPermission = "prompt";
  const retakeSlot = Number(params.get("retakeSlot"));
  let captureTarget = Number.isInteger(retakeSlot) && retakeSlot >= 1 && retakeSlot <= product.slots
    ? retakeSlot - 1 : null;
  // Chỉ chấp nhận URL quay về đúng trang Studio cùng nguồn gốc và sản phẩm.
  const studioReturn = (() => {
    const requested = params.get("studioReturn");
    if (!requested || captureTarget === null) return null;
    let target;
    try { target = new URL(requested, location.href); }
    catch { return null; }
    const studio = new URL("studio.html", location.href);
    return target.origin === studio.origin && target.pathname === studio.pathname
      && target.searchParams.get("fromPreview") === "1"
      && Number(target.searchParams.get("productId")) === productId ? target : null;
  })();
  let didRetake = false;
  let busy = false;
  let suppressTrackEnded = false;

  const $ = (selector) => document.querySelector(selector);
  const video = $("#camera-video");
  const cameraSelect = $("#camera-select");
  const filterSelect = $("#filter-select");
  const captureButton = $("#capture-button");
  const cameraToggle = $("#camera-toggle");
  const continueButton = $("#continue-studio-button");
  const photoGrid = $("#photo-grid");

  // Đọc ảnh và bộ lọc của đúng sản phẩm, bỏ dữ liệu phiên sai cấu trúc.
  function loadStore() {
    try {
      const value = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
      if (value?.productId !== productId || !Array.isArray(value.photos)) return { photos: [], filters: [] };
      return {
        photos: value.photos.map((photo) => typeof photo === "string" && photo.startsWith("data:image/") ? photo : null),
        filters: Array.isArray(value.filters) ? value.filters : [],
      };
    } catch {
      return { photos: [], filters: [] };
    }
  }

  // Lưu ảnh tạm theo sản phẩm và báo lỗi nếu sessionStorage hết dung lượng.
  function persistStore() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        productId,
        code: product.code,
        slots: product.slots,
        photos: store.photos,
        filters: store.filters,
        updatedAt: new Date().toISOString(),
      }));
      return true;
    } catch {
      setCameraError("storage");
      return false;
    }
  }

  function visiblePhotos() { return Array.from({ length: product.slots }, (_, index) => store.photos[index] || null); }
  function visibleCount() { return visiblePhotos().filter(Boolean).length; }
  function firstEmptySlot() { return visiblePhotos().findIndex((photo) => !photo); }
  function extraCount() { return store.photos.slice(product.slots).filter(Boolean).length; }

  // Đồng bộ tên/mã sản phẩm, khung đang chọn và các liên kết điều hướng.
  function updateProductChrome() {
    $("#photobooth-product-code").textContent = product.code;
    $("#photobooth-product-name").textContent = product.name;
    $("#photobooth-product-layout").textContent = product.layout;
    $("#available-photo-button").href = product.detail;
    $("#available-photo-button-main").href = product.detail;
    const selectedFrame = $("#photobooth-frame-name");
    selectedFrame.textContent = frame.label;
    selectedFrame.dataset.frame = frame.id;
    $("#back-to-selection").href = "studio-select.html?" + flowQuery;
    $("#error-back-link").href = "studio-select.html?" + flowQuery;
    document.title = `Memoria Lab | Chụp ảnh ${product.name}`;
  }

  // Dựng lại các ô ảnh, thao tác chụp lại/xóa và số lượng ảnh còn thiếu.
  function renderPhotos() {
    const photos = visiblePhotos();
    photoGrid.replaceChildren(...photos.map((photo, index) => {
      const slot = document.createElement("div");
      slot.className = `photobooth-photo-slot${captureTarget === index ? " is-targeted" : ""}`;
      const number = document.createElement("span");
      number.className = "photobooth-photo-slot__number";
      number.textContent = String(index + 1).padStart(2, "0");
      slot.append(number);
      if (photo) {
        const image = document.createElement("img");
        image.className = "photobooth-photo-slot__image";
        image.src = photo;
        image.alt = `Ảnh ${index + 1}`;
        slot.append(image);
      } else {
        const empty = document.createElement("div");
        empty.className = "photobooth-photo-slot__empty";
        empty.textContent = "Ô ảnh đang trống";
        slot.append(empty);
      }
      const actions = document.createElement("div");
      actions.className = "photobooth-photo-slot__actions";
      const retake = document.createElement("button");
      retake.type = "button";
      retake.textContent = photo ? "Chụp lại ảnh này" : "Chụp ảnh ô này";
      retake.disabled = Boolean(studioReturn) && index !== retakeSlot - 1;
      retake.addEventListener("click", () => { captureTarget = index; renderPhotos(); updateCameraControls(); captureButton.focus(); });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Xóa ảnh";
      remove.disabled = !photo || Boolean(studioReturn);
      remove.addEventListener("click", () => { store.photos[index] = null; store.filters[index] = null; persistStore(); captureTarget = null; renderPhotos(); updateCameraControls(); });
      actions.append(retake, remove);
      slot.append(actions);
      return slot;
    }));
    $("#photo-count-badge").textContent = `${visibleCount()} / ${product.slots} ảnh`;
    const retained = $("#retained-note");
    if (extraCount()) {
      retained.hidden = false;
      retained.textContent = `Bạn đang đổi sang khung ${product.code} ít ô hơn. ${extraCount()} ảnh thừa vẫn được giữ trong bộ nhớ tạm và sẽ trở lại nếu bạn chọn khung nhiều ô hơn.`;
    } else retained.hidden = true;
  }

  // Khóa/mở nút điều khiển theo stream, tiến độ ảnh và chế độ chụp lại.
  function updateCameraControls() {
    const ready = Boolean(stream) && !busy;
    const complete = visibleCount() >= product.slots;
    captureButton.disabled = !ready || ((complete || studioReturn) && captureTarget === null);
    cameraToggle.checked = Boolean(stream);
    cameraToggle.disabled = busy;
    cameraSelect.disabled = !stream || busy;
    filterSelect.disabled = busy;
    continueButton.disabled = studioReturn ? !didRetake : visibleCount() !== product.slots;
  }

  function updateCameraStatus(live, label) {
    $("#camera-status-label").textContent = label;
    $("#camera-live-label").textContent = live ? "Trực tiếp" : "Chưa bật";
    $(".photobooth-camera-status").classList.toggle("is-live", live);
    $(".photobooth-live-badge").classList.toggle("is-live", live);
  }

  // Hiển thị hướng xử lý phù hợp với từng lỗi cấp quyền, thiết bị hoặc lưu trữ.
  function setCameraError(kind) {
    const messages = {
      prompt: ["Camera chưa được cấp quyền", "Hãy bấm Thử lại và cho phép trình duyệt truy cập camera khi được hỏi."],
      denied: ["Camera bị từ chối quyền", "Quyền camera đang bị chặn. Hãy cấp lại quyền trong cài đặt trình duyệt rồi thử lại."],
      notfound: ["Không tìm thấy camera", "Thiết bị này chưa có camera khả dụng. Bạn có thể quay lại để chọn cách dùng ảnh có sẵn."],
      notreadable: ["Camera đang được sử dụng", "Camera có thể đang bị một ứng dụng khác sử dụng. Hãy đóng ứng dụng đó rồi thử lại."],
      ended: ["Camera bị ngắt kết nối", "Luồng camera đã dừng hoặc thiết bị bị ngắt kết nối. Hãy kiểm tra thiết bị rồi thử lại."],
      unsupported: ["Camera chưa sẵn sàng", "Trình duyệt hoặc môi trường hiện tại không thể mở camera. Hãy thử lại trên trang được chạy bằng HTTPS."],
      storage: ["Không thể giữ ảnh trong phiên", "Bộ nhớ tạm của trình duyệt đã đầy. Hãy xóa bớt ảnh rồi thử lại."],
    };
    const [title, message] = messages[kind] || messages.unsupported;
    $("#camera-error-title").textContent = title;
    $("#camera-error-message").textContent = message;
    $("#camera-error").hidden = false;
    $("#camera-placeholder").classList.add("is-error");
    $("#camera-placeholder").hidden = false;
    video.hidden = true;
    updateCameraStatus(false, title);
    updateCameraControls();
  }

  function clearCameraError() {
    $("#camera-error").hidden = true;
    $("#camera-placeholder").hidden = true;
    $("#camera-placeholder").classList.remove("is-error");
    video.hidden = false;
  }

  function classifyCameraError(error) {
    const name = error?.name || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") return cameraPermission === "prompt" ? "prompt" : "denied";
    if (name === "NotFoundError" || name === "DevicesNotFoundError") return "notfound";
    if (name === "NotReadableError" || name === "TrackStartError") return "notreadable";
    return "unsupported";
  }

  // Theo dõi trạng thái quyền camera nếu Permissions API khả dụng.
  async function readCameraPermission() {
    try {
      const result = await navigator.permissions.query({ name: "camera" });
      cameraPermission = result.state;
      result.addEventListener("change", () => { cameraPermission = result.state; });
    } catch { cameraPermission = "prompt"; }
  }

  // Liệt kê thiết bị video sau khi trình duyệt đã cấp quyền truy cập camera.
  async function populateCameraList() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
    const selected = cameraSelect.value;
    cameraSelect.replaceChildren();
    devices.forEach((device, index) => {
      const option = document.createElement("option");
      option.value = device.deviceId;
      option.textContent = device.label || `Camera ${index + 1}`;
      cameraSelect.append(option);
    });
    if (selected && devices.some((device) => device.deviceId === selected)) cameraSelect.value = selected;
    cameraSelect.disabled = !stream || busy || devices.length < 2;
    if (!devices.length) setCameraError("notfound");
  }

  function handleTrackEnded() {
    if (!suppressTrackEnded && stream) {
      stopCamera();
      setCameraError("ended");
    }
  }

  // Dừng mọi track và xóa stream khỏi video khi rời trang hoặc tắt camera.
  function stopCamera() {
    suppressTrackEnded = true;
    stream?.getTracks().forEach((track) => track.stop());
    suppressTrackEnded = false;
    stream = null;
    video.srcObject = null;
    video.hidden = false;
    $("#camera-placeholder").hidden = false;
    cameraToggle.checked = false;
    updateCameraStatus(false, "Camera đang tắt");
    updateCameraControls();
  }

  // Mở camera đã chọn, gắn sự kiện track và phân loại lỗi nếu không khởi tạo được.
  async function startCamera() {
    if (busy) return;
    stopCamera();
    $("#camera-error").hidden = true;
    cameraToggle.checked = true;
    if (window.location.protocol === "file:" || !navigator.mediaDevices?.getUserMedia) { setCameraError("unsupported"); return; }
    updateCameraStatus(false, "Đang xin quyền camera…");
    try {
      const selectedDevice = cameraSelect.value;
      const constraints = { video: selectedDevice ? { deviceId: { exact: selectedDevice } } : { facingMode: "user" }, audio: false };
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getVideoTracks().forEach((track) => track.addEventListener("ended", handleTrackEnded, { once: true }));
      video.srcObject = stream;
      clearCameraError();
      await video.play().catch(() => {});
      updateCameraStatus(true, "Camera đã sẵn sàng");
      await populateCameraList();
      updateCameraControls();
    } catch (error) {
      stopCamera();
      setCameraError(classifyCameraError(error));
    }
  }

  function wait(ms) { return new Promise((resolve) => window.setTimeout(resolve, ms)); }

  // Hiển thị lần lượt số giây trước khi chụp nếu người dùng bật hẹn giờ.
  async function countdown(seconds) {
    if (!seconds) return;
    const display = $("#countdown-display");
    display.hidden = false;
    for (let value = seconds; value > 0; value -= 1) { display.textContent = value; await wait(1000); }
    display.hidden = true;
  }

  // Chụp frame hiện tại, áp dụng lật gương/bộ lọc rồi mã hóa JPEG tạm.
  function captureFrame() {
    if (!stream || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) return null;
    const width = video.videoWidth;
    const height = video.videoHeight;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    const mirrored = $("#mirror-toggle").checked;
    context.save();
    if (mirrored) { context.translate(width, 0); context.scale(-1, 1); }
    context.filter = canvasFilters[filterSelect.value] || "none";
    context.drawImage(video, 0, 0, width, height);
    context.restore();
    return canvas.toDataURL("image/jpeg", .9);
  }

  // Ghi ảnh vào ô đích, cập nhật trạng thái chụp lại và hiệu ứng flash.
  async function capturePhoto() {
    if (captureButton.disabled || !stream || busy) return;
    const target = captureTarget ?? firstEmptySlot();
    if (target < 0 || target >= product.slots) return;
    busy = true;
    updateCameraControls();
    await countdown(Number($("#countdown-select").value));
    const image = captureFrame();
    if (image) {
      store.photos[target] = image;
      store.filters[target] = filterSelect.value;
      persistStore();
      if (studioReturn && target === retakeSlot - 1) didRetake = true;
      captureTarget = null;
      $("#camera-flash").classList.remove("is-flashing");
      void $("#camera-flash").offsetWidth;
      $("#camera-flash").classList.add("is-flashing");
      renderPhotos();
    }
    busy = false;
    updateCameraControls();
  }

  // Nối điều khiển giao diện với camera và các bước tiếp theo của luồng sáng tạo.
  $("#mirror-toggle").addEventListener("change", (event) => video.classList.toggle("is-mirrored", event.target.checked));
  filterSelect.addEventListener("change", (event) => { video.style.filter = filterValues[event.target.value] || "none"; });
  cameraToggle.addEventListener("change", (event) => { if (event.target.checked) startCamera(); else stopCamera(); });
  captureButton.addEventListener("click", capturePhoto);
  $("#retry-camera-button").addEventListener("click", startCamera);
  cameraSelect.addEventListener("change", () => startCamera());
  $("#back-to-selection").addEventListener("click", stopCamera);
  $("#error-back-link").addEventListener("click", stopCamera);
  $("#available-photo-button").addEventListener("click", stopCamera);
  $("#available-photo-button-main").addEventListener("click", stopCamera);
  continueButton.addEventListener("click", () => {
    if ((studioReturn ? !didRetake : visibleCount() !== product.slots) || !persistStore()) return;
    stopCamera();
    if (studioReturn) {
      studioReturn.searchParams.set("retakenSlot", String(retakeSlot));
      window.location.assign(studioReturn.href);
      return;
    }
    window.location.href = "studio.html?" + flowQuery;
  });
  window.addEventListener("pagehide", stopCamera);
  window.addEventListener("beforeunload", stopCamera);

  updateProductChrome();
  renderPhotos();
  updateCameraStatus(false, "Camera đang tắt");
  updateCameraControls();
  readCameraPermission();
})();
