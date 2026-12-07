/* Memoria Lab: Tạo nhóm ô ảnh theo cấu hình từng sản phẩm. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function buildPhotoUploader({ product, $ }) {
    const groups = Array.isArray(product.photoUploadGroups)
      ? product.photoUploadGroups
      : [];
    if (!groups.length) return;

    const uploadSection = document.createElement("section");
    uploadSection.className = "photostrip-customizer";
    uploadSection.setAttribute("aria-labelledby", "photo-customizer-title");

    const heading = document.createElement("h2");
    heading.id = "photo-customizer-title";
    heading.textContent = "Tải ảnh cá nhân hóa";

    const help = document.createElement("p");
    help.className = "photostrip-customizer__help";
    help.textContent =
      "Chọn ảnh từ thiết bị cho từng vị trí để xem trước. Ảnh hiện chỉ hiển thị trong phiên trình duyệt này, chưa được gửi lên máy chủ hoặc lưu kèm giỏ hàng.";

    const groupsContainer = document.createElement("div");
    groupsContainer.className = "photostrip-customizer__groups";
    const temporaryUrls = new Set();
    const status = document.createElement("p");
    status.className = "photostrip-customizer__status";
    status.setAttribute("role", "status");

    groups.forEach((group, groupIndex) => {
      const groupCard = document.createElement("section");
      groupCard.className = "photostrip-upload-group";

      const groupHeading = document.createElement("h3");
      groupHeading.textContent = group.label || `Nhóm ảnh ${groupIndex + 1}`;

      const grid = document.createElement("div");
      grid.className = "photostrip-upload-grid";
      grid.dataset.layout = group.layout || "grid-2";
      const groupState = { nextIndex: 0 };

      function addPhotoSlot() {
        api.appendPhotoSlot({ group, groupState, grid, temporaryUrls, status });
      }

      const initialCount =
        Number.isSafeInteger(group.count) && group.count > 0 ? group.count : 1;
      for (let index = 0; index < initialCount; index += 1) addPhotoSlot();

      const maxCount =
        group.allowMore === true && Number.isSafeInteger(group.maxCount)
          ? Math.max(initialCount, group.maxCount)
          : initialCount;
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

    uploadSection.append(heading, help, groupsContainer, status);
    $(".product-detail").after(uploadSection);

    window.addEventListener("beforeunload", () => {
      temporaryUrls.forEach((url) => URL.revokeObjectURL(url));
      temporaryUrls.clear();
    });
  }
  api.buildPhotoUploader = buildPhotoUploader;
})();
