/* Memoria Lab: Ảnh chính, ảnh nhỏ và lỗi tải ảnh. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function renderGallery({ $, $$, product }) {
    const gallery = $(".product-gallery");
    const photos = [product.image, ...(product.gallery || []).slice(0, 2)];
    const viewLabels = $$(".gallery-thumbs label", gallery);
    const stages = $$(".gallery-stage img", gallery);
    const radios = $$(".gallery-input", gallery);
    viewLabels.slice(photos.length).forEach((label) => {
      label.hidden = true;
    });

    function setGalleryImage(image, source, description) {
      image.alt = description;
      image.addEventListener(
        "error",
        () => {
          image.alt = "Ảnh sản phẩm hiện chưa tải được";
          image.removeAttribute("src");
        },
        { once: true },
      );
      image.src = source;
    }

    photos.forEach((source, index) => {
      const label = viewLabels[index].textContent.trim();
      setGalleryImage(stages[index], source, `${label} – ${product.name}`);
      if (photos.length > 1) {
        setGalleryImage($("img", viewLabels[index]), source, "");
        radios[index].setAttribute("aria-label", label);
        radios[index].hidden = false;
      }
    });
    if (photos.length > 1) {
      gallery.classList.add("product-gallery--multiple");
      $(".gallery-thumbs", gallery).hidden = false;
      $(".gallery-disclosure", gallery).hidden = false;
    }

    api.setupLightbox({ $, radios, photos, gallery, product });
  }
  api.renderGallery = renderGallery;
})();
