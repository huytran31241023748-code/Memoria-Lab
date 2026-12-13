

/* Memoria Lab — hiệu ứng mùa đông và chuyển động tinh tế cho trang Sản phẩm/Chi tiết. */
(() => {
  "use strict";

  // Tôn trọng thiết lập giảm chuyển động của người dùng.
  const reduceMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  // Tạo lớp tuyết trang trí.
  const canvas = document.createElement("canvas");
  canvas.className = "memoria-snowfall";
  canvas.setAttribute("aria-hidden", "true");
  const useCrystalSnow = document.body.hasAttribute("data-catalog-snow");

  // Chỉ khởi tạo Canvas khi trình duyệt thực sự hỗ trợ Canvas 2D.
  // JSDOM không có CanvasRenderingContext2D nên bỏ qua hiệu ứng tuyết.
  let context = null;

  if (typeof window.CanvasRenderingContext2D === "function") {
    try {
      context = canvas.getContext("2d");
    } catch {
      context = null;
    }
  }

  let width = 0;
  let height = 0;
  let flakes = [];
  let frame = 0;
  let running = false;

  function makeSnowCrystal() {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 48;
    const brush = sprite.getContext("2d");
    brush.translate(24, 24);
    brush.lineCap = "round";
    brush.beginPath();

    for (let arm = 0; arm < 6; arm++) {
      brush.moveTo(0, 0);
      brush.lineTo(0, -20);
      brush.moveTo(-6, -15);
      brush.lineTo(0, -9);
      brush.lineTo(6, -15);
      brush.moveTo(-4, -19);
      brush.lineTo(0, -15);
      brush.lineTo(4, -19);
      brush.rotate(Math.PI / 3);
    }

    brush.lineWidth = 4.2;
    brush.strokeStyle = document.body.hasAttribute("data-snow-white") ? "#fffdf9" : "#aa9aaf";
    brush.stroke();
    brush.lineWidth = 2.65;
    brush.strokeStyle = "#fffdf9";
    brush.stroke();
    return sprite;
  }

  const crystal = context && useCrystalSnow ? makeSnowCrystal() : null;

  function resize() {
    if (!context) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.min(
      64,
      Math.max(22, Math.round(width / 20))
    );

    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: crystal ? 4.5 + Math.random() * 5 : 1 + Math.random() * 2.2,
      speed: 0.35 + Math.random() * 0.9,
      drift: -0.35 + Math.random() * 0.7,
      sway: Math.random() * Math.PI * 2,
      opacity: 0.28 + Math.random() * 0.5
    }));
  }

  function draw() {
    if (!context || !running || document.hidden) {
      frame = 0;
      return;
    }

    context.clearRect(0, 0, width, height);

    for (const flake of flakes) {
      flake.sway += 0.012;
      flake.x += flake.drift + Math.sin(flake.sway) * 0.35;
      flake.y += flake.speed;

      const edge = 10;
      if (flake.y > height + edge) {
        flake.y = -edge;
        flake.x = Math.random() * width;
      }

      if (flake.x < -edge) {
        flake.x = width + edge;
      }

      if (flake.x > width + edge) {
        flake.x = -edge;
      }

      if (crystal) {
        const size = flake.radius * 2;
        context.save();
        context.globalAlpha = flake.opacity;
        context.translate(flake.x, flake.y);
        context.rotate(flake.sway);
        context.drawImage(crystal, -flake.radius, -flake.radius, size, size);
        context.restore();
        continue;
      }

      context.beginPath();
      context.arc(
        flake.x,
        flake.y,
        flake.radius,
        0,
        Math.PI * 2
      );

      context.fillStyle =
        "rgba(255,255,255," + flake.opacity + ")";

      context.fill();
    }

    frame = window.requestAnimationFrame(draw);
  }

  function start() {
    if (
      !context ||
      reduceMotion ||
      running ||
      document.hidden ||
      typeof window.requestAnimationFrame !== "function"
    ) {
      return;
    }

    running = true;

    if (!frame) {
      frame = window.requestAnimationFrame(draw);
    }
  }

  function stop() {
    running = false;

    if (
      frame &&
      typeof window.cancelAnimationFrame === "function"
    ) {
      window.cancelAnimationFrame(frame);
    }

    frame = 0;
  }

  // Khởi tạo hiệu ứng tuyết.
  if (context) {
    document.body.appendChild(canvas);
    resize();

    if (reduceMotion) {
      canvas.hidden = true;
    } else {
      start();

      window.addEventListener("resize", resize, {
        passive: true
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          stop();
        } else {
          start();
        }
      });
    }
  }

  // Hiệu ứng xuất hiện khi cuộn trang.
  // Nếu không hỗ trợ IntersectionObserver, phần tử vẫn hiển thị.
  const revealTargets = [
    ".page-title .container",
    ".product-search",
    ".product-attribute-filters",
    ".product-toolbar",
    ".product-card",
    ".product-detail",
    ".product-tabs",
    ".related-products"
  ].join(",");

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
              }
            });
          },
          {
            threshold: 0.08,
            rootMargin: "0px 0px -24px 0px"
          }
        )
      : null;

  const reveal = (root = document) => {
    root.querySelectorAll(revealTargets).forEach(
      (element, index) => {
        if (element.classList.contains("ml-reveal")) {
          return;
        }

        element.classList.add("ml-reveal");

        if (element.matches(".product-card")) {
          element.style.setProperty(
            "--ml-reveal-delay",
            (index % 8) * 55 + "ms"
          );
        }

        if (reduceMotion) {
          element.classList.add("is-visible");
        } else if (observer) {
          observer.observe(element);
        } else {
          element.classList.add("is-visible");
        }
      }
    );
  };

  reveal();

  // Theo dõi sản phẩm được tải thêm từ API.
  const list = document.querySelector("#product-list");

  if (
    list &&
    "MutationObserver" in window
  ) {
    const mutationObserver = new MutationObserver(() => {
      reveal(list);
    });

    mutationObserver.observe(list, {
      childList: true,
      subtree: true
    });
  }

  // Đảm bảo tất cả phần tử hiện ngay khi người dùng giảm chuyển động.
  if (reduceMotion) {
    document.querySelectorAll(".ml-reveal").forEach((element) => {
      element.classList.add("is-visible");
    });
  }
})();
