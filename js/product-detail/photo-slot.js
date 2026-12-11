/* Memoria Lab: Một ô ảnh có preview cục bộ và upload đã xác minh qua dịch vụ Yến. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
  const MAX_BYTES = 10_000_000;

  async function uploadSourceFile(file) {
    const { apiRequest } = await import("../core/api-client.js");
    const initialized = await apiRequest("uploads", {
      method: "POST",
      body: JSON.stringify({ purpose: "source", mime_type: file.type, size_bytes: file.size }),
    });
    const upload = initialized?.data;
    if (!Number.isSafeInteger(upload?.file_id) || typeof upload.upload_url !== "string"
      || upload.upload_method !== "PUT" || upload.status !== "pending"
      || upload.purpose !== "source") {
      throw new Error("Dịch vụ upload không trả về lượt tải ảnh hợp lệ.");
    }
    const response = await fetch(upload.upload_url, {
      method: "PUT",
      headers: upload.upload_headers,
      body: file,
      credentials: "omit",
    });
    if (!response.ok) throw new Error(`Không tải được ảnh lên kho lưu trữ (HTTP ${response.status}).`);
    const completed = await apiRequest(`uploads/${upload.file_id}/complete`, {
      method: "POST",
      body: "{}",
    });
    const ready = completed?.data;
    if (ready?.file_id !== upload.file_id || ready.status !== "ready"
      || ready.purpose !== "source" || ready.mime_type !== file.type
      || ready.size_bytes !== file.size) {
      throw new Error("Ảnh chưa được dịch vụ xác minh hoàn tất.");
    }
    return ready;
  }

  function appendPhotoSlot({ group, groupState, grid, temporaryUrls, status, onChange = () => {} }) {
    groupState.nextIndex += 1;
    const slotNumber = groupState.nextIndex;
    const slot = document.createElement("article");
    slot.className = "photostrip-upload-slot";
    slot.dataset.slotIndex = String(slotNumber);
    slot.dataset.uploadState = "empty";

    const picker = document.createElement("label");
    picker.className = "photostrip-upload-slot__picker";
    const preview = document.createElement("img");
    preview.className = "photostrip-upload-slot__image";
    preview.alt = `Ảnh xem trước ${slotNumber}`;
    preview.hidden = true;

    const prompt = document.createElement("span");
    prompt.className = "photostrip-upload-slot__prompt";
    prompt.textContent = "＋ Chọn ảnh";

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp";
    input.setAttribute("aria-label", `${group.label || "Ảnh"} – vị trí ${slotNumber}`);

    const caption = document.createElement("span");
    caption.className = "photostrip-upload-slot__caption";
    caption.textContent = `Ảnh ${slotNumber}`;

    const stateLabel = document.createElement("span");
    stateLabel.className = "photostrip-upload-slot__state";
    stateLabel.setAttribute("role", "status");
    stateLabel.textContent = "Chưa chọn ảnh";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "photostrip-upload-slot__remove";
    removeButton.textContent = "Gỡ ảnh";
    removeButton.hidden = true;

    const loginLink = document.createElement("a");
    loginLink.className = "photostrip-upload-slot__login";
    loginLink.href = "login.html";
    loginLink.target = "_blank";
    loginLink.rel = "noopener";
    loginLink.textContent = "Đăng nhập ở tab mới rồi thử lại";
    loginLink.hidden = true;

    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "photostrip-upload-slot__retry";
    retryButton.textContent = "Thử tải lại";
    retryButton.hidden = true;

    let objectUrl = null;
    let selectedFile = null;
    let fileId = null;
    let requestSequence = 0;

    function publish() {
      slot.dataset.uploadState = fileId ? "ready" : selectedFile ? slot.dataset.uploadState : "empty";
      slot.dataset.fileId = fileId ? String(fileId) : "";
      onChange({ slot, file: selectedFile, fileId, state: slot.dataset.uploadState, slotNumber });
      window.dispatchEvent(new CustomEvent("memoria:product-photos-updated"));
    }
    function releasePreview() {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        temporaryUrls.delete(objectUrl);
        objectUrl = null;
      }
    }
    function setState(state, message, isError = false) {
      slot.dataset.uploadState = state;
      stateLabel.textContent = message;
      stateLabel.dataset.state = isError ? "error" : state;
      retryButton.hidden = !["failed", "needs-login"].includes(state);
      loginLink.hidden = state !== "needs-login";
      publish();
    }
    function clearSlot() {
      requestSequence += 1;
      releasePreview();
      selectedFile = null;
      fileId = null;
      input.value = "";
      preview.removeAttribute("src");
      preview.hidden = true;
      prompt.hidden = false;
      removeButton.hidden = true;
      retryButton.hidden = true;
      loginLink.hidden = true;
      slot.classList.remove("has-image");
      setState("empty", "Chưa chọn ảnh");
      status.textContent = `Đã gỡ ảnh ở vị trí ${slotNumber}.`;
    }
    async function validateAndUpload(file) {
      const sequence = ++requestSequence;
      if (!ALLOWED_TYPES.has(file.type) || file.size < 1 || file.size > MAX_BYTES) {
        clearSlot();
        setState("failed", "Ảnh phải là JPG, PNG hoặc WebP và không quá 10 MB.", true);
        status.textContent = "Tệp không đúng định dạng hoặc vượt giới hạn 10 MB.";
        return;
      }
      releasePreview();
      selectedFile = file;
      fileId = null;
      objectUrl = URL.createObjectURL(file);
      temporaryUrls.add(objectUrl);
      preview.src = objectUrl;
      preview.hidden = false;
      prompt.hidden = true;
      removeButton.hidden = false;
      slot.classList.add("has-image");
      setState("checking", "Đang kiểm tra ảnh…");
      status.textContent = `Đang kiểm tra ${file.name}.`;

      try {
        const decoded = await createImageBitmap(file);
        if (sequence !== requestSequence) { decoded.close(); return; }
        decoded.close();
        setState("uploading", "Đang tải ảnh lên…");
        status.textContent = `Đang tải ảnh ${slotNumber} lên kho lưu trữ.`;
        const saved = await uploadSourceFile(file);
        if (sequence !== requestSequence) return;
        fileId = saved.file_id;
        setState("ready", "Đã tải và xác minh");
        status.textContent = `Ảnh ${slotNumber} đã tải lên và xác minh thành công.`;
      } catch (error) {
        if (sequence !== requestSequence) return;
        if (error.status === 401 || error.code === "AUTH_REQUIRED") {
          setState("needs-login", "Cần đăng nhập để tải ảnh lên", true);
          status.textContent = "Ảnh đang được giữ trong trang này. Đăng nhập để tiếp tục tải lên; chưa thể dùng ảnh này để hoàn thiện sản phẩm.";
        } else {
          setState("failed", error.message || "Tải ảnh thất bại. Vui lòng thử lại.", true);
          status.textContent = error.message || "Tải ảnh thất bại. Vui lòng thử lại.";
        }
      }
    }

    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (file) void validateAndUpload(file);
    });
    retryButton.addEventListener("click", () => {
      if (selectedFile) void validateAndUpload(selectedFile);
    });
    removeButton.addEventListener("click", clearSlot);
    picker.append(preview, prompt, input);
    slot.append(picker, caption, stateLabel, loginLink, retryButton, removeButton);
    grid.append(slot);
    publish();
    return { slot, getState: () => slot.dataset.uploadState, getFileId: () => fileId, getFile: () => selectedFile, clear: clearSlot };
  }
  api.appendPhotoSlot = appendPhotoSlot;
  api.uploadProductSourceFile = uploadSourceFile;
})();