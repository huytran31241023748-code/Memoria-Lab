/* Memoria Lab: Tạo nhóm upload theo cấu hình API của sản phẩm. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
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
    help.textContent = "Ảnh được kiểm tra, tải lên và xác minh qua dịch vụ lưu trữ dùng chung. Chỉ ảnh có trạng thái “Đã tải và xác minh” mới đủ điều kiện bàn giao sang bước tiếp theo.";

    const summary = document.createElement("p");
    summary.className = "photostrip-customizer__summary";
    summary.setAttribute("role", "status");
    summary.setAttribute("aria-live", "polite");
    const groupsContainer = document.createElement("div");
    groupsContainer.className = "photostrip-customizer__groups";
    const temporaryUrls = new Set();
    const slotHandles = [];
    const studioSupported = [1, 2, 3, 5].includes(Number(product.id));
    const continueButton = document.createElement("button");
    continueButton.type = "button";
    continueButton.className = "btn btn--primary photostrip-customizer__continue";
    continueButton.textContent = "Tiếp tục thiết kế tại Studio";
    continueButton.hidden = !studioSupported;
    continueButton.disabled = true;

    function updateSummary() {
      const all = slotHandles.flatMap(group => group.slots);
      const required = all.filter(slot => slot.required);
      const ready = required.filter(slot => slot.getState() === "ready").length;
      const pending = required.filter(slot => ["checking", "uploading"].includes(slot.getState())).length;
      const failed = required.filter(slot => ["failed", "needs-login"].includes(slot.getState())).length;
      const missing = required.length - ready - pending - failed;
      summary.textContent = pending
        ? `Đã xác minh ${ready}/${required.length} ảnh · ${pending} ảnh đang xử lý.`
        : failed
          ? `Đã xác minh ${ready}/${required.length} ảnh · ${failed} ảnh cần đăng nhập hoặc thử tải lại.`
          : missing
            ? `Còn thiếu ${missing} ảnh trong ${required.length} vị trí bắt buộc.`
            : `Đã tải và xác minh đủ ${ready} ảnh.`;
      summary.dataset.state = failed ? "error" : missing || pending ? "info" : "success";
      uploadSection.dataset.requiredPhotoCount = String(required.length);
      uploadSection.dataset.readyPhotoCount = String(ready);
      uploadSection.dataset.photosReady = String(ready === required.length && required.length > 0);
      continueButton.disabled = !studioSupported || ready !== required.length || pending > 0 || failed > 0 || required.length === 0;
    }

    groups.forEach((group, groupIndex) => {
      const groupCard = document.createElement("section");
      groupCard.className = "photostrip-upload-group";
      groupCard.dataset.componentIndex = String(groupIndex + 1);
      const groupHeading = document.createElement("h3");
      groupHeading.textContent = group.label || `Thành phần ${groupIndex + 1}`;
      const grid = document.createElement("div");
      grid.className = "photostrip-upload-grid";
      grid.dataset.layout = group.layout || "grid-2";
      const groupState = { nextIndex: 0 };
      const initialCount = Number.isSafeInteger(group.count) && group.count > 0 ? group.count : 1;
      const maxCount = group.allowMore === true && Number.isSafeInteger(group.maxCount)
        ? Math.max(initialCount, group.maxCount) : initialCount;
      const groupHandle = { slots: [], requiredCount: initialCount };
      function addPhotoSlot(required = true) {
        const slot = api.appendPhotoSlot({
          group, groupState, grid, temporaryUrls, status: summary,
          onChange: updateSummary,
        });
        slot.required = required;
        groupHandle.slots.push(slot);
        updateSummary();
      }
      for (let index = 0; index < initialCount; index += 1) addPhotoSlot(true);
      groupCard.append(groupHeading, grid);
      if (maxCount > initialCount) {
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "photostrip-upload-group__add";
        addButton.textContent = `＋ Thêm ảnh (tối đa ${maxCount})`;
        addButton.addEventListener("click", () => {
          if (groupState.nextIndex >= maxCount) return;
          addPhotoSlot(true);
          if (groupState.nextIndex >= maxCount) addButton.disabled = true;
        });
        groupCard.append(addButton);
      }
      groupsContainer.append(groupCard);
      slotHandles.push(groupHandle);
    });

    if (Number(product.id) === 7) {
      const qrNote = document.createElement("p");
      qrNote.className = "photostrip-customizer__help";
      qrNote.textContent = "Vùng QR là thành phần cố định của sản phẩm. Không cần tạo trang kỷ niệm số ở bước này; QR được xử lý theo luồng đơn hàng.";
      groupsContainer.append(qrNote);
    }
    if (Number(product.id) === 8) {
      const comboNote = document.createElement("p");
      comboNote.className = "photostrip-customizer__help";
      comboNote.textContent = "Combo gồm hai nhóm ảnh riêng. Hai nhóm được giữ cùng một sản phẩm combo, không tách thành hai sản phẩm trong giỏ.";
      groupsContainer.append(comboNote);
    }
    if ([4, 6].includes(Number(product.id))) {
      const layoutNote = document.createElement("p");
      layoutNote.className = "photostrip-customizer__help";
      layoutNote.textContent = "Công cụ chọn bố cục và căn/cắt ảnh đang chờ Vanh cung cấp. Hiện chỉ hiển thị số vị trí ảnh theo cấu hình sản phẩm, không giả lập công cụ chưa được bàn giao.";
      groupsContainer.append(layoutNote);
    }
    uploadSection.append(heading, help, groupsContainer, summary);
    if (studioSupported) uploadSection.append(continueButton);
    $(".product-detail").after(uploadSection);
    updateSummary();

    uploadSection.getUploadedPhotoState = () => ({
      productId: Number(product.id),
      groups: slotHandles.map((group, index) => ({
        componentIndex: index + 1,
        photos: group.slots.map((slot, slotIndex) => ({
          slotIndex: slotIndex + 1,
          fileId: slot.getFileId(),
          state: slot.getState(),
        })),
      })),
      ready: uploadSection.dataset.photosReady === "true",
    });
    window.MemoriaProductDetailPhotoState = uploadSection.getUploadedPhotoState;

    continueButton.addEventListener("click", async () => {
      if (continueButton.disabled) return;
      continueButton.disabled = true;
      continueButton.textContent = "Đang chuyển ảnh sang Studio…";
      try {
        const { beginProductStudioHandoff } = await import("./studio-handoff.js");
        await beginProductStudioHandoff({
          product,
          photoState: uploadSection.getUploadedPhotoState(),
          documentRef: document,
        });
      } catch (error) {
        summary.textContent = error.message || "Không thể chuyển ảnh sang Studio. Vui lòng thử lại.";
        summary.dataset.state = "error";
        continueButton.disabled = false;
        continueButton.textContent = "Thử chuyển sang Studio lại";
        if (error.status === 401) {
          summary.textContent += " Ảnh đã xác minh vẫn được giữ; hãy đăng nhập lại rồi thử tiếp tục.";
        }
      }
    });

    // Không cho giỏ hàng âm thầm bỏ qua file upload chưa được gắn vào thiết kế/dòng hàng.
    const addButton = $("#detail-add-to-cart");
    addButton?.addEventListener("click", event => {
      const state = uploadSection.getUploadedPhotoState();
      const selected = state.groups.flatMap(group => group.photos)
        .filter(photo => photo.state !== "empty");
      if (!selected.length) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (selected.some(photo => photo.state !== "ready")) {
        summary.textContent = "Bạn đã chọn ảnh nhưng vẫn còn ảnh chưa tải và xác minh thành công. Hãy đăng nhập hoặc thử tải lại từng ảnh trước khi tiếp tục.";
        summary.dataset.state = "error";
        return;
      }
      if (studioSupported) {
        summary.textContent = "Ảnh đã được xác minh. Bấm “Tiếp tục thiết kế tại Studio” để mở đúng sản phẩm và chuyển ảnh theo thứ tự.";
      } else {
        summary.textContent = "Ảnh đã được xác minh nhưng công cụ bố cục/căn cắt và lưu thiết kế cho sản phẩm này chưa được Vanh bàn giao. Ảnh chưa được gắn vào giỏ; không thể báo hoàn tất ở bước này.";
      }
      summary.dataset.state = "info";
    }, true);
    window.addEventListener("beforeunload", () => {
      temporaryUrls.forEach(url => URL.revokeObjectURL(url));
      temporaryUrls.clear();
    }, { once: true });
  }
  api.buildPhotoUploader = buildPhotoUploader;
})();