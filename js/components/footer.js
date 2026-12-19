
/**
 * MEMORIA LAB - SHARED FOOTER
 *
 * 1. Load HTML footer dùng chung.
 * 2. Đồng bộ danh mục sản phẩm từ Products API.
 * 3. Tái sử dụng hiệu ứng tuyết của Memory.
 */

(() => {
  "use strict";

  // Đường dẫn được xác định dựa trên vị trí file footer.js.
  const scriptUrl = document.currentScript.src;

  const footerUrl = new URL(
    "../../site-footer.html",
    scriptUrl
  );

  const apiScriptUrl = new URL(
    "../core/products-api.js",
    scriptUrl
  );

  const snowModuleUrl = new URL(
    "../memory/festive-effects.js",
    scriptUrl
  );

  /**
   * Đảm bảo Products API đã được tải.
   * Nếu trang đã có API thì sử dụng lại.
   */
  async function ensureProductApi() {
    if (window.MemoriaProductApi) {
      return window.MemoriaProductApi;
    }

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");

      script.src = apiScriptUrl.href;

      script.onload = resolve;

      script.onerror = () => {
        reject(new Error("Không thể tải Products API."));
      };

      document.head.appendChild(script);
    });

    if (!window.MemoriaProductApi) {
      throw new Error("Products API chưa được khởi tạo.");
    }

    return window.MemoriaProductApi;
  }

  /**
   * Tải và đồng bộ danh mục sản phẩm.
   */
  async function syncFooterCategories(footer) {
    const nav = footer.querySelector(
      "[data-footer-categories]"
    );

    if (!nav) return;

    try {
      const api = await ensureProductApi();

      const categories = await api.categories();

      const categoryMap = new Map(
        categories.map(({ code, name }) => [code, name])
      );

      let visibleCount = 0;

      nav.querySelectorAll("[data-category-link]").forEach(link => {
        const code = link.dataset.categoryLink;
        const name = categoryMap.get(code);

        if (!name) {
          link.hidden = true;
          return;
        }

        link.hidden = false;
        link.textContent = name;

        // Giữ đúng cơ chế điều hướng hiện có của trang sản phẩm.
        link.href =
          `products.html?category=${encodeURIComponent(code)}` +
          "#danh-sach-san-pham";

        visibleCount++;
      });

      // Ẩn nhóm danh mục nếu API không trả về danh mục nào.
      const categoryColumn = nav.closest(".site-footer__nav");

      if (categoryColumn) {
        categoryColumn.hidden = visibleCount === 0;
      }

    } catch (error) {
      // Giữ các liên kết HTML dự phòng khi API gặp lỗi.
      console.warn(
        "[Memoria Footer] Không đồng bộ được danh mục:",
        error
      );
    }
  }

  /**
   * Tái sử dụng hiệu ứng tuyết từ Memory.
   * Không tạo animation hoặc thuật toán tuyết mới.
   */
  async function mountFooterSnow(footer) {
    const snow = footer.querySelector("[data-footer-snow]");

    if (!snow) return;

    try {
      const { fillMemorySnow } = await import(snowModuleUrl.href);

      const view = window;

      const reducedMotion = view.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );

      const narrow = view.matchMedia(
        "(max-width: 599px)"
      );

      function prepareSnow() {
        if (reducedMotion.matches) {
          snow.replaceChildren();
          snow.classList.remove("memory-snow--in-view");
          snow.hidden = true;
          return;
        }

        snow.hidden = false;

        // Sử dụng chính hàm tạo tuyết của Memory.
        fillMemorySnow(
          snow,
          narrow.matches ? 24 : 40
        );
      }

      prepareSnow();

      // Chỉ chạy animation khi footer xuất hiện trong màn hình.
      if ("IntersectionObserver" in view) {
        const observer = new IntersectionObserver(
          ([entry]) => {
            snow.classList.toggle(
              "memory-snow--in-view",
              entry.isIntersecting
            );
          },
          {
            threshold: 0.05
          }
        );

        observer.observe(footer);
      } else {
        snow.classList.add("memory-snow--in-view");
      }

      reducedMotion.addEventListener("change", prepareSnow);
      narrow.addEventListener("change", prepareSnow);

    } catch (error) {
      console.warn(
        "[Memoria Footer] Không thể khởi chạy hiệu ứng tuyết:",
        error
      );

      snow.hidden = true;
    }
  }

  /**
   * Tải HTML footer và đưa vào trang.
   */
  async function loadFooter() {
    const placeholder = document.querySelector(
      "[data-site-footer]"
    );

    if (!placeholder) return;

    try {
      const response = await fetch(footerUrl.href, {
        cache: "no-cache"
      });

      if (!response.ok) {
        throw new Error(
          `Không thể tải footer: HTTP ${response.status}`
        );
      }

      const html = await response.text();

      const template = document.createElement("template");

      template.innerHTML = html.trim();

      const footer = template.content.querySelector(
        "footer.site-footer"
      );

      if (!footer) {
        throw new Error("HTML footer không hợp lệ.");
      }

      // Thay placeholder bằng footer dùng chung.
      placeholder.replaceWith(footer);

      // Khởi chạy hai chức năng độc lập.
      await Promise.allSettled([
        syncFooterCategories(footer),
        mountFooterSnow(footer)
      ]);

    } catch (error) {
      console.error(
        "[Memoria Footer] Lỗi tải footer:",
        error
      );
    }
  }

  // Chờ HTML của trang được phân tích xong.
  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      loadFooter,
      { once: true }
    );
  } else {
    loadFooter();
  }

})();
