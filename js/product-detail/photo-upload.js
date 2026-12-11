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
    const productPageOnly = [4, 6, 7, 8].includes(Number(product.id));
    let pendingSaved = false;
    const continueButton = document.createElement("button");
    continueButton.type = "button";
    continueButton.className = "btn btn--primary photostrip-customizer__continue";
    continueButton.textContent = "Tiếp tục thiết kế tại Studio";
    continueButton.hidden = !studioSupported;
    continueButton.disabled = true;
    const savePhotosButton = document.createElement("button");
    savePhotosButton.type = "button";
    savePhotosButton.className = "btn btn--primary photostrip-customizer__continue";
    savePhotosButton.textContent = "Lưu ảnh vào dòng giỏ (chờ hoàn thiện)";
    savePhotosButton.hidden = !studioSupported && !productPageOnly;
    savePhotosButton.disabled = true;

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
      summary.dataset.state = failed ? "error" : pending ? "processing" : missing ? "incomplete" : "photos-ready";
      uploadSection.dataset.state = summary.dataset.state;
      uploadSection.dataset.requiredPhotoCount = String(required.length);
      uploadSection.dataset.readyPhotoCount = String(ready);
      uploadSection.dataset.photosReady = String(ready === required.length && required.length > 0);
      continueButton.disabled = !studioSupported || ready !== required.length || pending > 0 || failed > 0 || required.length === 0;
      savePhotosButton.hidden = !productPageOnly && (!studioSupported || ready === required.length);
      savePhotosButton.disabled = (!productPageOnly && !studioSupported) || ready === 0 || pending > 0 || failed > 0 || pendingSaved || (studioSupported && ready === required.length);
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
      const groupHandle = { slots: [], requiredCount: initialCount, layout: group.layout || null, maxCount };
      function addPhotoSlot(required = true) {
        const slot = api.appendPhotoSlot({
          group, groupState, grid, temporaryUrls, status: summary,
          onChange: () => {
            pendingSaved = false;
            savePhotosButton.textContent = "Lưu ảnh vào dòng giỏ (chờ hoàn thiện)";
            updateSummary();
          },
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
        groupHandle.addButton = addButton;
        groupCard.append(addButton);
      }
      groupsContainer.append(groupCard);
      slotHandles.push(groupHandle);
    });

    if (Number(product.id) === 7) {
      const qrNote = document.createElement("p");
      qrNote.className = "photostrip-customizer__help";
      qrNote.textContent = "Vùng QR là thành phần cố định của sản phẩm. Không cần tạo trang kỷ niệm số ở bước này; QR được xử lý theo luồng đơn hàng.";
      const qrArea = document.createElement("div");
      qrArea.className = "photostrip-customizer__qr-area";
      qrArea.setAttribute("role", "img");
      qrArea.setAttribute("aria-label", "Vùng QR cố định; mã QR được tạo theo luồng đơn hàng sau checkout");
      const qrTitle = document.createElement("strong");
      qrTitle.textContent = "VÙNG QR CỐ ĐỊNH";
      const qrDescription = document.createElement("span");
      qrDescription.textContent = "QR sẽ được cấp sau checkout";
      qrArea.append(qrTitle, qrDescription);
      groupsContainer.append(qrNote, qrArea);
    }
    if (Number(product.id) === 8) {
      const comboNote = document.createElement("p");
      comboNote.className = "photostrip-customizer__help";
      comboNote.textContent = "Combo gồm hai nhóm ảnh riêng. Hai nhóm được giữ cùng một sản phẩm combo, không tách thành hai sản phẩm trong giỏ.";
      groupsContainer.append(comboNote);
    }
    if ([4, 6, 7, 8].includes(Number(product.id))) {
      const layoutNote = document.createElement("p");
      layoutNote.className = "photostrip-customizer__help";
      layoutNote.textContent = "Công cụ chọn bố cục, căn/cắt và xuất thiết kế đang chờ Vanh bàn giao. Ảnh đã xác minh có thể lưu vào một dòng giỏ ở trạng thái chờ hoàn thiện; chưa được xem là thiết kế hoàn chỉnh hoặc đủ điều kiện thanh toán.";
      groupsContainer.append(layoutNote);
    }
    uploadSection.append(heading, help, groupsContainer, summary);
    if (studioSupported) uploadSection.append(continueButton);
    if (studioSupported || productPageOnly) uploadSection.append(savePhotosButton);
    $(".product-detail").after(uploadSection);
    updateSummary();

    uploadSection.getUploadedPhotoState = () => ({
      productId: Number(product.id),
      groups: slotHandles.map((group, index) => ({
        componentIndex: index + 1,
        layout: group.layout,
        photos: group.slots.map((slot, slotIndex) => ({
          slotIndex: slotIndex + 1,
          fileId: slot.getFileId(),
          state: slot.getState(),
        })),
      })),
      ready: uploadSection.dataset.photosReady === "true",
    });
    window.MemoriaProductDetailPhotoState = uploadSection.getUploadedPhotoState;

    async function restorePendingUploads() {
      const cartItemId = new URLSearchParams(window.location.search).get("cart_item_id");
      if (!cartItemId || (!productPageOnly && !studioSupported)) return;
      const key = `memoria:product-pending-uploads:${cartItemId}`;
      try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return;
        const pending = JSON.parse(raw);
        if (pending.product_id !== Number(product.id)
          || pending.cart_item_id !== Number(cartItemId)
          || !Array.isArray(pending.groups)
          || pending.groups.length !== slotHandles.length) {
          throw new Error("Dữ liệu ảnh đã lưu không khớp sản phẩm hiện tại.");
        }
        for (let groupIndex = 0; groupIndex < pending.groups.length; groupIndex += 1) {
          const savedGroup = pending.groups[groupIndex];
          const handle = slotHandles[groupIndex];
          if (!Array.isArray(savedGroup.file_ids)
            || savedGroup.file_ids.length < handle.requiredCount
            || savedGroup.file_ids.length > handle.maxCount) {
            throw new Error(`Số ảnh đã lưu của nhóm ${groupIndex + 1} không hợp lệ.`);
          }
          while (handle.slots.length < savedGroup.file_ids.length) {
            handle.addButton?.click();
            if (handle.slots.length < savedGroup.file_ids.length && handle.slots.length >= handle.maxCount) {
              throw new Error("Không thể khôi phục đủ vị trí ảnh đã lưu.");
            }
          }
          for (let index = 0; index < savedGroup.file_ids.length; index += 1) {
            const fileId = savedGroup.file_ids[index];
            if (fileId !== null) await handle.slots[index].restoreVerifiedFile(fileId);
          }
        }
        pendingSaved = true;
        savePhotosButton.removeAttribute("aria-busy");
        savePhotosButton.dataset.state = "success";
        savePhotosButton.textContent = "Ảnh đã lưu vào dòng giỏ";
        updateSummary();
        summary.textContent = "Đã khôi phục ảnh đã tải cho dòng giỏ này. Bạn có thể tiếp tục bổ sung hoặc hoàn thiện thiết kế.";
        summary.dataset.state = "photos-saved";
        uploadSection.dataset.state = "photos-saved";
      } catch (error) {
        summary.textContent = error.message || "Không thể khôi phục ảnh đã lưu. Vui lòng thử tải lại.";
        summary.dataset.state = "error";
        uploadSection.dataset.state = "error";
      }
    }
    void restorePendingUploads();

    async function savePhotos() {
      if (savePhotosButton.disabled) return;
      savePhotosButton.disabled = true;
      savePhotosButton.setAttribute("aria-busy", "true");
      savePhotosButton.dataset.state = "loading";
      savePhotosButton.textContent = "Đang lưu ảnh vào giỏ…";
      try {
        const { saveProductPhotosToCart } = await import("./studio-handoff.js");
        const pending = await saveProductPhotosToCart({
          product,
          photoState: uploadSection.getUploadedPhotoState(),
          documentRef: document,
        });
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("cart_item_id", String(pending.cart_item_id));
        nextUrl.searchParams.delete("guest_cart_item_id");
        window.history.replaceState(null, "", nextUrl);
        pendingSaved = true;
        savePhotosButton.textContent = "Ảnh đã lưu vào dòng giỏ";
        updateSummary();
        summary.textContent = `Đã lưu ${pending.groups.reduce((sum, group) => sum + group.file_ids.filter(Number.isSafeInteger).length, 0)} ảnh vào dòng giỏ #${pending.cart_item_id}. Ảnh được giữ trong phiên hiện tại; thiết kế chưa hoàn thiện nên dòng hàng chưa đủ điều kiện thanh toán.`;
        summary.dataset.state = "photos-saved";
        uploadSection.dataset.state = "photos-saved";
      } catch (error) {
        summary.textContent = error.message || "Không thể lưu ảnh vào giỏ. Vui lòng thử lại.";
        summary.dataset.state = "error";
        uploadSection.dataset.state = "error";
        savePhotosButton.removeAttribute("aria-busy");
        savePhotosButton.dataset.state = "error";
        savePhotosButton.disabled = false;
        savePhotosButton.textContent = "Thử lưu ảnh vào giỏ lại";
      }
    }
    savePhotosButton.addEventListener("click", savePhotos);

    continueButton.addEventListener("click", async () => {
      if (continueButton.disabled) return;
      continueButton.disabled = true;
      continueButton.setAttribute("aria-busy", "true");
      continueButton.dataset.state = "loading";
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
        uploadSection.dataset.state = "error";
        continueButton.removeAttribute("aria-busy");
        continueButton.dataset.state = "error";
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
        uploadSection.dataset.state = "error";
        return;
      }
      if (!state.ready) {
        void savePhotos();
        return;
      }
      if (studioSupported) {
        summary.textContent = "Ảnh đã được xác minh. Bấm “Tiếp tục thiết kế tại Studio” để mở đúng sản phẩm và chuyển ảnh theo thứ tự.";
      } else if (productPageOnly) {
        summary.textContent = pendingSaved
          ? "Ảnh đã được lưu vào đúng dòng giỏ. Không bấm thêm lần nữa để tránh tạo dòng trùng."
          : "Ảnh đã được xác minh. Bấm “Lưu ảnh vào dòng giỏ” để giữ ảnh trong phiên hiện tại; thiết kế vẫn chờ công cụ bố cục/căn cắt của Vanh.";
      }
      summary.dataset.state = "photos-ready";
      uploadSection.dataset.state = "photos-ready";
    }, true);
    window.addEventListener("beforeunload", () => {
      temporaryUrls.forEach(url => URL.revokeObjectURL(url));
      temporaryUrls.clear();
    }, { once: true });
  }
  api.buildPhotoUploader = buildPhotoUploader;
})();