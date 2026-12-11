export * from "../photobooth/index.js";

import {
  manageCamera, CAPTURE_FRAMES, selectCaptureFrame, CAPTURE_FILTERS,
  applyCaptureFilter, runCaptureCountdown, capturePhoto,
  reviewCapturedPhotos, transferPhotosToStudio
} from "../photobooth/index.js";

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
  const $ = selector => document.querySelector(selector);
  const video = $("#photobooth-camera");
  const fileInput = $("#photobooth-upload");
  const preview = $("#photobooth-preview");
  const status = $("#photobooth-status");
  const count = $("#photobooth-count");
  const countdownLabel = $("#photobooth-countdown");
  const captureButton = $("#photobooth-capture");
  const continueButton = $("#photobooth-continue");
  const mirrorButton = $("#photobooth-mirror");
  const camera = manageCamera({ video });
  let uploadedImage = null;
  let mirrored = true;
  let countdown = null;
  let objectUrl = null;

  const frameSelect = selectCaptureFrame({ onChange: frame => {
    document.documentElement.style.setProperty("--photobooth-slots", frame.slots);
    render();
  }});
  const filterSelect = applyCaptureFilter();
  const review = reviewCapturedPhotos({ limit: 4, onChange: render });

  function announce(message, error = false) {
    status.textContent = message;
    status.dataset.state = error ? "error" : "info";
  }
  function render() {
    const photos = review.getAll();
    count.textContent = `${photos.length}/${frameSelect.getSelected().slots} ảnh`;
    preview.replaceChildren();
    photos.forEach((src, index) => {
      const item = document.createElement("article");
      item.className = "photobooth-photo";
      const image = document.createElement("img");
      image.src = src; image.alt = `Ảnh đã chụp ${index + 1}`;
      const remove = document.createElement("button");
      remove.type = "button"; remove.textContent = "Chụp lại"; remove.setAttribute("aria-label", `Chụp lại ảnh ${index + 1}`);
      remove.addEventListener("click", () => { review.remove(index); announce("Đã bỏ ảnh. Bạn có thể chụp lại."); });
      item.append(image, remove); preview.append(item);
    });
    continueButton.disabled = photos.length === 0;
    captureButton.disabled = photos.length >= frameSelect.getSelected().slots;
  }
  async function startCamera() {
    try {
      await camera.start();
      $(".photobooth-viewfinder").dataset.cameraActive = "true";
      uploadedImage = null;
      announce("Camera đã sẵn sàng. Nhấn chụp để bắt đầu.");
    } catch (error) {
      announce(error.message || "Không mở được camera. Bạn có thể tải ảnh lên.", true);
    }
  }
  $("#photobooth-start").addEventListener("click", startCamera);
  $("#photobooth-stop").addEventListener("click", () => { camera.stop(); delete $(".photobooth-viewfinder").dataset.cameraActive; announce("Đã tắt camera."); });
  mirrorButton.addEventListener("click", () => {
    mirrored = !mirrored;
    video.classList.toggle("is-mirrored", mirrored);
    mirrorButton.setAttribute("aria-pressed", String(mirrored));
    mirrorButton.textContent = `Lật gương: ${mirrored ? "bật" : "tắt"}`;
  });
  $("#photobooth-frame").addEventListener("change", event => {
    frameSelect.select(event.target.value);
    announce(`Đã chọn ${frameSelect.getSelected().name}.`);
  });
  $("#photobooth-filter").addEventListener("change", event => {
    filterSelect.select(event.target.value);
    video.style.filter = filterSelect.getSelected().css;
  });
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      announce("Vui lòng chọn ảnh JPG, PNG hoặc WebP không quá 10 MB.", true);
      fileInput.value = ""; return;
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      uploadedImage = image;
      announce("Đã tải ảnh lên. Nhấn “Thêm ảnh” để đưa vào bộ ảnh.");
    };
    image.onerror = () => announce("Không đọc được ảnh này. Vui lòng chọn ảnh khác.", true);
    image.src = objectUrl;
  });
  captureButton.addEventListener("click", async () => {
    if (review.getAll().length >= frameSelect.getSelected().slots) return;
    captureButton.disabled = true;
    try {
      countdown = runCaptureCountdown({ seconds: 3, onTick: value => {
        countdownLabel.textContent = value ? String(value) : "Chụp!";
        countdownLabel.hidden = false;
      }});
      await countdown.promise;
      const photo = capturePhoto({
        video: uploadedImage ? null : video,
        image: uploadedImage,
        filter: filterSelect.getSelected().css,
        mirror: mirrored && !uploadedImage
      });
      review.add(photo);
      announce("Đã lưu ảnh. Bạn có thể chụp tiếp hoặc xem lại.");
      if (uploadedImage) uploadedImage = null;
    } catch (error) {
      if (error.name !== "AbortError") announce(error.message, true);
    } finally {
      countdownLabel.hidden = true;
      countdownLabel.textContent = "";
      captureButton.disabled = review.getAll().length >= frameSelect.getSelected().slots;
    }
  });
  $("#photobooth-cancel-countdown").addEventListener("click", () => countdown?.cancel());
  $("#photobooth-clear").addEventListener("click", () => {
    review.clear(); announce("Đã xóa toàn bộ ảnh. Bạn có thể bắt đầu lại.");
  });
  continueButton.addEventListener("click", () => {
    try {
      transferPhotosToStudio({
        photos: review.getAll(),
        frameId: frameSelect.getSelected().id,
        filterId: Object.keys(CAPTURE_FILTERS).find(key => CAPTURE_FILTERS[key] === filterSelect.getSelected()) || "natural"
      });
      announce("Đã lưu ảnh. Đang chuyển sang Studio…");
      window.location.href = "studio.html?source=photobooth";
    } catch (error) {
      announce(error.message || "Chưa thể chuyển ảnh sang Studio.", true);
    }
  });
  window.addEventListener("pagehide", () => {
    camera.stop();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  });
  // Keep the available layouts explicit in the UI if HTML is edited later.
  $("#photobooth-frame").replaceChildren(...CAPTURE_FRAMES.map(frame => new Option(frame.name, frame.id)));
  $("#photobooth-filter").replaceChildren(...Object.entries(CAPTURE_FILTERS).map(([id, filter]) => new Option(filter.name, id)));
  video.classList.add("is-mirrored");
  render();
});
