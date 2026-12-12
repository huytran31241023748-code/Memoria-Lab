/* Memoria Lab: Ảnh chính, ảnh nhỏ và lỗi tải ảnh. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function renderGallery({ $, $$, product }) {
    const gallery = $(".product-gallery");
    const photos = [product.image, ...(Array.isArray(product.gallery) ? product.gallery : [])]
      .filter(source => typeof source === "string" && source.trim()).slice(0, 3);
    const viewLabels = $$(".gallery-thumbs label", gallery);
    const stages = $$(".gallery-stage img", gallery);
    const radios = $$(".gallery-input", gallery);
    viewLabels.slice(photos.length).forEach((label) => {
      label.hidden = true;
    });
    if (!photos.length) {
      const message = document.createElement("p");
      message.textContent = "Ảnh sản phẩm chưa có.";
      $(".gallery-stage", gallery).replaceChildren(message);
      return;
    }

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
    }

    const stage = $(".gallery-stage", gallery);
    if (window.matchMedia?.("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      stage.addEventListener("pointermove", event => {
        const bounds = stage.getBoundingClientRect();
        stage.style.setProperty("--gallery-x", `${(0.5 - (event.clientX - bounds.left) / bounds.width) * 12}px`);
        stage.style.setProperty("--gallery-y", `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 12}px`);
      });
      stage.addEventListener("pointerleave", () => {
        stage.style.removeProperty("--gallery-x");
        stage.style.removeProperty("--gallery-y");
      });
    }
    api.setupLightbox({ $, radios, photos, gallery, product });
  }
  api.renderGallery = renderGallery;
})();
