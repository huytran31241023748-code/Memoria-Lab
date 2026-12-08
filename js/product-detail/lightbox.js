/* Memoria Lab: Ảnh toàn màn hình, phím mũi tên, Escape và trả focus. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function setupLightbox({ $, radios, photos, gallery, product }) {
    const stage = $(".gallery-stage", gallery);
    const lightbox = document.createElement("div");
    lightbox.className = "product-lightbox";
    lightbox.hidden = true;
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", `Ảnh sản phẩm ${product.name}`);
    lightbox.innerHTML = `
    <button class="product-lightbox__close" type="button" aria-label="Đóng ảnh">×</button>
    <button class="product-lightbox__arrow product-lightbox__prev" type="button" aria-label="Ảnh trước">‹</button>
    <img class="product-lightbox__image" alt="">
    <button class="product-lightbox__arrow product-lightbox__next" type="button" aria-label="Ảnh tiếp theo">›</button>
    <p class="product-lightbox__counter" aria-live="polite"></p>`;
    document.body.append(lightbox);
    const lightboxImage = $(".product-lightbox__image", lightbox);
    const lightboxCounter = $(".product-lightbox__counter", lightbox);
    let activePhoto = 0;
    let previousFocus = null;

    function currentPhotoIndex() {
      const checked = radios.findIndex((radio) => radio.checked);
      return checked >= 0 ? checked : 0;
    }
    function showPhoto(index) {
      activePhoto = (index + photos.length) % photos.length;
      if (radios[activePhoto]) radios[activePhoto].checked = true;
      lightboxImage.src = photos[activePhoto];
      lightboxImage.alt = `${product.name} – ảnh ${activePhoto + 1}`;
      lightboxCounter.textContent = `${activePhoto + 1} / ${photos.length}`;
    }
    function openLightbox() {
      previousFocus = document.activeElement;
      showPhoto(currentPhotoIndex());
      lightbox.hidden = false;
      document.body.classList.add("lightbox-open");
      $(".product-lightbox__close", lightbox).focus();
    }
    function closeLightbox() {
      lightbox.hidden = true;
      document.body.classList.remove("lightbox-open");
      if (previousFocus && previousFocus.isConnected) previousFocus.focus();
    }
    function movePhoto(step) {
      showPhoto(activePhoto + step);
    }

    stage.addEventListener("click", openLightbox);
    stage.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox();
      }
    });
    stage.tabIndex = 0;
    stage.setAttribute("role", "button");
    stage.setAttribute("aria-label", "Mở ảnh sản phẩm toàn màn hình");
    $(".product-lightbox__close", lightbox).addEventListener(
      "click",
      closeLightbox,
    );
    $(".product-lightbox__prev", lightbox).addEventListener("click", () =>
      movePhoto(-1),
    );
    $(".product-lightbox__next", lightbox).addEventListener("click", () =>
      movePhoto(1),
    );
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowLeft") {
        event.preventDefault();
        movePhoto(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        movePhoto(1);
      }
    });
  }
  api.setupLightbox = setupLightbox;
})();
