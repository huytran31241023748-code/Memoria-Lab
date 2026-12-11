/* Memoria Lab — hiệu ứng mùa đông và chuyển động tinh tế cho trang Sản phẩm/Chi tiết. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const canvas = document.createElement("canvas");
  canvas.className = "memoria-snowfall";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  const context = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let flakes = [];
  let frame = 0;
  let running = false;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(64, Math.max(22, Math.round(width / 20)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1 + Math.random() * 2.2,
      speed: .35 + Math.random() * .9,
      drift: -.35 + Math.random() * .7,
      sway: Math.random() * Math.PI * 2,
      opacity: .28 + Math.random() * .5
    }));
  }

  function draw() {
    if (!running || document.hidden) {
      frame = 0;
      return;
    }
    context.clearRect(0, 0, width, height);
    for (const flake of flakes) {
      flake.sway += .012;
      flake.x += flake.drift + Math.sin(flake.sway) * .35;
      flake.y += flake.speed;
      if (flake.y > height + 5) {
        flake.y = -8;
        flake.x = Math.random() * width;
      }
      if (flake.x < -8) flake.x = width + 5;
      if (flake.x > width + 8) flake.x = -5;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(255,255,255," + flake.opacity + ")";
      context.fill();
    }
    frame = window.requestAnimationFrame(draw);
  }

  function start() {
    if (reduceMotion || running) return;
    running = true;
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  function stop() {
    running = false;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  resize();
  if (reduceMotion) {
    canvas.hidden = true;
  } else {
    start();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
  }

  // Reveal theo cuộn trang; phần tử vẫn hiện nếu trình duyệt không hỗ trợ observer.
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
  const reveal = (root = document) => {
    root.querySelectorAll(revealTargets).forEach((element, index) => {
      if (element.classList.contains("ml-reveal")) return;
      element.classList.add("ml-reveal");
      if (element.matches(".product-card")) {
        element.style.setProperty("--ml-reveal-delay", (index % 8) * 55 + "ms");
      }
      if (observer) observer.observe(element);
      else element.classList.add("is-visible");
    });
  };

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: .08, rootMargin: "0px 0px -24px 0px" })
    : null;

  reveal();
  const list = document.querySelector("#product-list");
  if (list && "MutationObserver" in window) {
    new MutationObserver(() => reveal(list)).observe(list, { childList: true, subtree: true });
  }
  if (reduceMotion) {
    document.querySelectorAll(".ml-reveal").forEach(element => element.classList.add("is-visible"));
  }
})();
