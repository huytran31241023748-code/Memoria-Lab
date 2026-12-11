/* Product Detail: upload and verify one source image, then expose its state to the handoff. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});

  function appendPhotoSlot({ group, groupState, grid, temporaryUrls, status, initialFileId = null, onChange = () => {} }) {
    groupState.nextIndex += 1;
    const slotIndex = groupState.nextIndex;
    const slot = document.createElement("div");
    slot.className = "photostrip-upload-slot";
    const picker = document.createElement("label");
    picker.className = "photostrip-upload-slot__picker";
    const preview = document.createElement("img");
    preview.className = "photostrip-upload-slot__image";
    preview.alt = `Ảnh xem trước ${slotIndex}`;
    preview.hidden = true;
    const prompt = document.createElement("span");
    prompt.className = "photostrip-upload-slot__prompt";
    prompt.textContent = "＋ Chọn ảnh";
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp";
    input.setAttribute("aria-label", `${group.label || "Ảnh"} – vị trí ${slotIndex}`);
    const caption = document.createElement("span");
    caption.className = "photostrip-upload-slot__caption";
    caption.textContent = `Ảnh ${slotIndex}`;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "photostrip-upload-slot__remove";
    removeButton.textContent = "Gỡ ảnh";
    removeButton.hidden = true;
    let objectUrl = null;
    let fileId = Number.isSafeInteger(Number(initialFileId)) && Number(initialFileId) > 0 ? Number(initialFileId) : null;
    let state = fileId ? "ready" : "empty";
    if (fileId) {
      prompt.textContent = "Đã tải ảnh · chọn để thay";
      prompt.hidden = false;
      removeButton.hidden = false;
      slot.classList.add("has-image");
    }

    function revokePreview() {
      if (!objectUrl) return;
      URL.revokeObjectURL(objectUrl);
      temporaryUrls.delete(objectUrl);
      objectUrl = null;
    }
    function clearSlot() {
      revokePreview();
      input.value = "";
      fileId = null;
      state = "empty";
      preview.removeAttribute("src");
      preview.hidden = true;
      prompt.hidden = false;
      removeButton.hidden = true;
      slot.classList.remove("has-image");
      onChange();
    }
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        clearSlot();
        status.textContent = "Vui lòng chọn ảnh JPG, PNG hoặc WebP.";
        return;
      }
      revokePreview();
      objectUrl = URL.createObjectURL(file);
      temporaryUrls.add(objectUrl);
      preview.src = objectUrl;
      preview.hidden = false;
      prompt.hidden = true;
      removeButton.hidden = false;
      slot.classList.add("has-image");
      state = "uploading";
      fileId = null;
      status.textContent = `Đang tải và xác minh ảnh ${slotIndex}…`;
      onChange();
      try {
        const { uploadProductSourceFile } = await import("./upload-service.js");
        const ready = await uploadProductSourceFile(file);
        fileId = ready.file_id;
        state = "ready";
        status.textContent = `Đã tải và xác minh ảnh ${slotIndex}.`;
      } catch (error) {
        state = "failed";
        status.textContent = error.message || "Không tải được ảnh. Vui lòng thử lại.";
      }
      onChange();
    });
    removeButton.addEventListener("click", clearSlot);
    picker.append(preview, prompt, input);
    slot.append(picker, caption, removeButton);
    grid.append(slot);
    return {
      slotIndex,
      getFileId: () => fileId,
      getState: () => state,
      clear: clearSlot,
    };
  }
  api.appendPhotoSlot = appendPhotoSlot;
})();
