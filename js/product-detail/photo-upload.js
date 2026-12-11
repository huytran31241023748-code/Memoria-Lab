/* Product Detail: source upload groups and the handoff button to Studio. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  const STUDIO_PRODUCTS = new Set([1, 2, 3, 4, 5, 6]);

  function buildPhotoUploader({ product, $ }) {
    const groups = Array.isArray(product.photoUploadGroups) ? product.photoUploadGroups : [];
    if (!groups.length) return;
    const uploadSection = document.createElement("section");
    uploadSection.className = "photostrip-customizer";
    uploadSection.setAttribute("aria-labelledby", "photo-customizer-title");
    const heading = document.createElement("h2");
    heading.id = "photo-customizer-title";
    heading.textContent = "Tải ảnh cá nhân hóa";
    const help = document.createElement("p");
    help.className = "photostrip-customizer__help";
    help.textContent = "Ảnh được tải lên và xác minh trước khi chuyển sang Studio.";
    const summary = document.createElement("p");
    summary.className = "photostrip-customizer__summary";
    summary.setAttribute("role", "status");
    summary.setAttribute("aria-live", "polite");
    const groupsContainer = document.createElement("div");
    groupsContainer.className = "photostrip-customizer__groups";
    const temporaryUrls = new Set();
    const slotHandles = [];
    const studioSupported = STUDIO_PRODUCTS.has(Number(product.id));
    let savedHandoff = null;
    try {
      const candidate = JSON.parse(sessionStorage.getItem("memoria:product-studio-handoff") || "null");
      if (candidate?.source === "upload" && Number(candidate.product_id) === Number(product.id)) savedHandoff = candidate;
    } catch {}
    const continueButton = document.createElement("button");
    continueButton.type = "button";
    continueButton.className = "btn btn--primary photostrip-customizer__continue";
    continueButton.textContent = "Tiếp tục thiết kế tại Studio";
    continueButton.hidden = !studioSupported;
    continueButton.disabled = true;

    function getUploadedPhotoState() {
      return {
        productId: Number(product.id),
        groups: [{ componentIndex: 1, photos: slotHandles.map((slot) => ({ slotIndex: slot.slotIndex, fileId: slot.getFileId(), state: slot.getState() })) }],
        ready: slotHandles.length > 0 && slotHandles.every((slot) => slot.getState() === "ready"),
      };
    }
    function updateSummary() {
      const state = getUploadedPhotoState();
      const ready = state.groups[0].photos.filter((photo) => photo.state === "ready").length;
      const pending = state.groups[0].photos.filter((photo) => ["uploading", "checking"].includes(photo.state)).length;
      const failed = state.groups[0].photos.filter((photo) => photo.state === "failed").length;
      summary.textContent = pending ? `Đã xác minh ${ready}/${slotHandles.length} ảnh · ${pending} ảnh đang xử lý.` : failed ? `Đã xác minh ${ready}/${slotHandles.length} ảnh · ${failed} ảnh cần tải lại.` : `Đã tải và xác minh ${ready}/${slotHandles.length} ảnh.`;
      summary.dataset.state = failed ? "error" : ready === slotHandles.length ? "success" : "info";
      continueButton.disabled = !state.ready;
    }

    groups.forEach((group, groupIndex) => {
      const groupCard = document.createElement("section");
      groupCard.className = "photostrip-upload-group";
      const groupHeading = document.createElement("h3");
      groupHeading.textContent = group.label || `Nhóm ảnh ${groupIndex + 1}`;
      const grid = document.createElement("div");
      grid.className = "photostrip-upload-grid";
      grid.dataset.layout = group.layout || "grid-2";
      const groupState = { nextIndex: 0 };
      const initialCount = Number.isSafeInteger(group.count) && group.count > 0 ? group.count : 1;
      const maxCount = group.allowMore === true && Number.isSafeInteger(group.maxCount) ? Math.max(initialCount, group.maxCount) : initialCount;
      const handles = [];
      const addPhotoSlot = () => {
        const slot = api.appendPhotoSlot({ group, groupState, grid, temporaryUrls, status: summary, initialFileId: savedHandoff?.file_ids?.[slotHandles.length] ?? null, onChange: updateSummary });
        handles.push(slot);
        slotHandles.push(slot);
        updateSummary();
      };
      for (let index = 0; index < initialCount; index += 1) addPhotoSlot();
      groupCard.append(groupHeading, grid);
      if (maxCount > initialCount) {
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "photostrip-upload-group__add";
        addButton.textContent = "＋ Thêm ảnh";
        addButton.addEventListener("click", () => {
          if (groupState.nextIndex >= maxCount) return;
          addPhotoSlot();
          if (groupState.nextIndex >= maxCount) addButton.disabled = true;
        });
        groupCard.append(addButton);
      }
      groupsContainer.append(groupCard);
    });
    if (Number(product.id) === 7) {
      const note = document.createElement("p");
      note.className = "photostrip-customizer__help";
      note.textContent = "QR là thành phần cố định; trang kỷ niệm số được xử lý ở luồng đơn hàng.";
      groupsContainer.append(note);
    }
    if (Number(product.id) === 8) {
      const note = document.createElement("p");
      note.className = "photostrip-customizer__help";
      note.textContent = "Combo giữ riêng hai nhóm ảnh và chưa chuyển vào Studio một canvas duy nhất.";
      groupsContainer.append(note);
    }
    uploadSection.append(heading, help, groupsContainer, summary);
    if (studioSupported) uploadSection.append(continueButton);
    $(".product-detail").after(uploadSection);
    updateSummary();
    uploadSection.getUploadedPhotoState = getUploadedPhotoState;
    window.MemoriaProductDetailPhotoState = getUploadedPhotoState;
    continueButton.addEventListener("click", async () => {
      if (continueButton.disabled) return;
      continueButton.disabled = true;
      try {
        const { beginProductStudioHandoff } = await import("./studio-handoff.js");
        const options = Object.fromEntries([...document.querySelectorAll("#detail-choices select")].map((select) => [select.dataset.optionLabel || select.id, select.value]));
        await beginProductStudioHandoff({ product, photoState: getUploadedPhotoState(), options, personalNote: $("#personal-note")?.value || "" });
      } catch (error) {
        summary.textContent = error.message || "Không thể chuyển ảnh sang Studio. Vui lòng thử lại.";
        summary.dataset.state = "error";
        continueButton.disabled = false;
      }
    });
    window.addEventListener("beforeunload", () => temporaryUrls.forEach((url) => URL.revokeObjectURL(url)), { once: true });
  }
  api.buildPhotoUploader = buildPhotoUploader;
})();
