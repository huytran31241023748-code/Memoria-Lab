// Hiệu ứng tuyết theo viewport và tương tác làm tan tuyết, có hỗ trợ reduced-motion và nội dung render động.
const frostSelector = [
  ".catalog-hero__action",
  ".catalog-help > .btn",
  "#product-list > .product-card:is(:nth-child(3n + 1), :nth-child(6n + 2))",
  "#product-list > .product-card:nth-child(4n + 2) .product-card__add-btn"
].join(",");

const clampProgress = value => Math.max(0, Math.min(1, value));
const meltLevels = [1, .78, .54, .3, 0];

// mountCatalogFrost: gắn hiệu ứng tuyết và listener viewport.
export function mountCatalogFrost(header, selector = frostSelector) {
  const hero = document.querySelector(".catalog-hero");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controls = new WeakMap();
  let targets = [];
  let frame = 0;

// paint: tính tiến độ hiệu ứng theo vị trí viewport.
  function paint() {
    frame = 0;
    const motion = !reducedMotion.matches;
    const height = window.innerHeight;
    const viewportEntry = height * .95;
    const settlingDistance = Math.min(260, Math.max(98, height * .28));
    if (hero) {
      const bounds = hero.getBoundingClientRect();
      const progress = clampProgress((header.offsetHeight - bounds.top) / bounds.height);
      const swing = Math.sin(progress * Math.PI * 3.8) * (1 - progress) * 9;
      hero.style.setProperty("--catalog-scroll-progress", motion ? progress.toFixed(3) : "0");
      hero.style.setProperty("--catalog-scroll-swing", motion ? `${swing.toFixed(2)}deg` : "0deg");
    }
    const layers = targets.map(({ element, control, delay }) => {
      const cap = getComputedStyle(element, "::before");
      const attachedToCard = control.host === element;
      const left = attachedToCard ? 0 : element.offsetLeft + element.clientLeft;
      const top = attachedToCard ? 0 : element.offsetTop + element.clientTop;
      const stage = motion
        ? clampProgress((viewportEntry - element.getBoundingClientRect().top - delay) / settlingDistance)
        : 1;
      return {
        stage,
        left: left + parseFloat(cap.left),
        top: top + parseFloat(cap.top),
        width: cap.width,
        height: cap.height
      };
    });

    targets.forEach(({ element, control: { button, taps } }, index) => {
      const layer = layers[index];
      element.style.setProperty("--frost-progress", layer.stage.toFixed(3));
      button.style.left = `${layer.left}px`;
      button.style.top = `${layer.top}px`;
      button.style.width = layer.width;
      button.style.height = layer.height;
      const active = layer.stage > .18 && meltLevels[taps] > 0;
      button.style.pointerEvents = active ? "auto" : "none";
      button.tabIndex = active ? 0 : -1;
    });
  }

// queuePaint: xử lý một bước riêng của module giao diện.
  function queuePaint() {
    if (!frame) frame = window.requestAnimationFrame(paint);
  }

// prepareControl: tạo vùng tương tác làm tan tuyết.
  function prepareControl(element) {
    const existing = controls.get(element);
    if (existing) return existing;

    const isCard = element.matches(".product-card");
    const host = isCard ? element : element.parentElement;
    const origin = isCard ? element.querySelector(".product-card__title-link") : element;
    const title = origin.textContent.trim();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "catalog-frost-hitbox";
    button.setAttribute("aria-label", `Làm tan tuyết ở ${title}`);
    host.classList.add("catalog-frost-host");
    host.append(button);

    const control = { button, host, taps: 0, finish: 0 };
    controls.set(element, control);
    button.addEventListener("click", event => {
      if (control.taps === meltLevels.length - 1) return;
      const remaining = meltLevels[++control.taps];
      element.classList.add("catalog-frost-melting");
      element.style.setProperty("--frost-remaining", remaining);
      window.clearTimeout(control.finish);

      if (!reducedMotion.matches) {
        const fleck = document.createElement("i");
        fleck.setAttribute("aria-hidden", "true");
        fleck.style.setProperty("--frost-drop-x", event.detail ? `${event.offsetX}px` : "50%");
        fleck.style.setProperty("--frost-drop-drift", `${Math.round(Math.random() * 18 - 9)}px`);
        button.append(fleck);
        window.setTimeout(() => fleck.remove(), 320);
      }

      control.finish = window.setTimeout(() => {
        element.classList.remove("catalog-frost-melting");
        if (!remaining) button.hidden = true;
      }, reducedMotion.matches ? 0 : 325);

      if (!remaining) {
        button.tabIndex = -1;
        button.style.pointerEvents = "none";
        if (event.detail === 0 && document.activeElement === button) origin.focus({ preventScroll: true });
      }
    });
    return control;
  }

// refresh: đồng bộ mục tiêu hiệu ứng khi nội dung thay đổi.
  function refresh() {
    targets = [...document.querySelectorAll(selector)].filter(element => element.getClientRects().length).map((element, index) => {
      if (!element.querySelector(":scope > .catalog-frost-flakes")) {
        const flakes = document.createElement("span");
        flakes.className = "catalog-frost-flakes";
        flakes.setAttribute("aria-hidden", "true");
        flakes.append(...Array.from({ length: 3 }, () => document.createElement("i")));
        element.append(flakes);
      }
      return { element, control: prepareControl(element), delay: index % 4 * 13 };
    });
    paint();
  }

  window.addEventListener("scroll", queuePaint, { passive: true });
  window.addEventListener("resize", queuePaint, { passive: true });
  reducedMotion.addEventListener("change", queuePaint);
  refresh();
  return refresh;
}
