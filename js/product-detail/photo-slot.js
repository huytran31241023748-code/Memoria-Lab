/* Memoria Lab: Chọn, gỡ, xem ảnh và giải phóng object URL của một ô. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function appendPhotoSlot({ group, groupState, grid, temporaryUrls, status }) {
    groupState.nextIndex += 1;
    const slotNumber = groupState.nextIndex;
    const slot = document.createElement("div");
    slot.className = "photostrip-upload-slot";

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
    input.setAttribute(
      "aria-label",
      `${group.label || "Ảnh"} – vị trí ${slotNumber}`,
    );

    const caption = document.createElement("span");
    caption.className = "photostrip-upload-slot__caption";
    caption.textContent = `Ảnh ${slotNumber}`;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "photostrip-upload-slot__remove";
    removeButton.textContent = "Gỡ ảnh";
    removeButton.hidden = true;

    let objectUrl = null;
    function clearSlot() {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        temporaryUrls.delete(objectUrl);
        objectUrl = null;
      }
      input.value = "";
      preview.removeAttribute("src");
      preview.hidden = true;
      prompt.hidden = false;
      removeButton.hidden = true;
      slot.classList.remove("has-image");
    }

    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        clearSlot();
        status.textContent = "Vui lòng chọn ảnh JPG, PNG hoặc WebP.";
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        clearSlot();
        status.textContent = "Mỗi ảnh không được vượt quá 10 MB.";
        return;
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        temporaryUrls.delete(objectUrl);
      }
      objectUrl = URL.createObjectURL(file);
      temporaryUrls.add(objectUrl);
      preview.src = objectUrl;
      preview.hidden = false;
      prompt.hidden = true;
      removeButton.hidden = false;
      slot.classList.add("has-image");
      status.textContent = `Đã chọn ${file.name} cho vị trí ${slotNumber}.`;
    });

    preview.addEventListener("error", () => {
      clearSlot();
      status.textContent = "Không đọc được ảnh. Vui lòng chọn ảnh JPG, PNG hoặc WebP hợp lệ.";
    });
    removeButton.addEventListener("click", clearSlot);
    picker.append(preview, prompt, input);
    slot.append(picker, caption, removeButton);
    grid.append(slot);
  }
  api.appendPhotoSlot = appendPhotoSlot;
})();
