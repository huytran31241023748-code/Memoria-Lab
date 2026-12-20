const counts = new WeakMap();
const formatter = new Intl.NumberFormat("vi-VN");

const preferences = new WeakMap();
function allowed(node) {
  const win = node.ownerDocument.defaultView;
  if (!preferences.has(win)) preferences.set(win, win.matchMedia?.("(prefers-reduced-motion: reduce)"));
  return !node.closest("[hidden]") && !preferences.get(win)?.matches;
}

export function reveal(node, frames, duration, delay = 0) {
  if (node && allowed(node)) node.animate?.(frames, {duration, delay, easing: "ease-out", fill: "backwards"});
}

// Chừa sẵn chiều rộng theo nhãn cuối cùng. Trình đọc màn hình luôn nhận giá trị thực.
export function countUp(node, value, suffix = "") {
  const win = node.ownerDocument.defaultView;
  if (!allowed(node) || !win.requestAnimationFrame || !/^\d+$/.test(String(value)) || BigInt(value) === 0n) return;
  counts.get(node)?.();
  const label = win.document.createElement("span");
  label.setAttribute("aria-hidden", "true");
  label.className = "admin-counter-layer";
  label.style.color = win.getComputedStyle(node).color;
  node.dataset.counting = "";
  label.textContent = "0" + suffix;
  node.append(label);
  let frame;
  let start;
  function stop() {
    win.cancelAnimationFrame(frame);
    label.remove();
    delete node.dataset.counting;
    counts.delete(node);
  }
  function tick(time) {
    start ??= time;
    const elapsed = Math.min(800, Math.round(time - start));
    if (elapsed >= 800 || !node.isConnected || !label.isConnected || !allowed(node)) return stop();
    label.textContent = formatter.format(BigInt(value) * BigInt(elapsed) / 800n) + suffix;
    frame = win.requestAnimationFrame(tick);
  }
  counts.set(node, stop);
  frame = win.requestAnimationFrame(tick);
}

const rise = [{opacity: 0, transform: "translateY(8px)"}, {opacity: 1, transform: "translateY(0)"}];
export function chartEntrance(root) {
  for (const path of root.querySelectorAll(".admin-dashboard-line, .admin-dashboard-area"))
    reveal(path, [{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0)"}], 600);
  for (const bar of root.querySelectorAll(".admin-dashboard-chart-bars rect"))
    reveal(bar, [{transform:"scaleY(0)"},{transform:"scaleY(1)"}], 500);
  for (const bar of root.querySelectorAll("progress, .av-progress > span"))
    reveal(bar, [{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0)"}], 600);
  for (const arc of root.querySelectorAll("circle[data-status]"))
    reveal(arc, [{strokeDasharray:"0 100"},{strokeDasharray:arc.getAttribute("stroke-dasharray")}], 600);
}

export function dashboardEntrance(root) {
  root.querySelectorAll("[data-dashboard-kpi]").forEach((card,i) => {
    reveal(card, rise, 250, i * 40);
    const node = card.querySelector("[data-count]");
    countUp(node, node.dataset.count, node.dataset.suffix);
  });
  chartEntrance(root);
}

export function mountAdminMotion(doc) {
  const nav = doc.querySelector(".admin-nav");
  if (!nav || !doc.body.classList.contains("admin-page") || nav.querySelector("[data-motion-indicator]")) return;
  const win = doc.defaultView;
  const indicator = doc.createElement("span");
  indicator.dataset.motionIndicator = "";
  indicator.setAttribute("aria-hidden","true");
  nav.prepend(indicator);
  function position() {
    const link = nav.querySelector('[aria-current="page"]');
    if (!link || nav.closest("[hidden]")) return;
    const box = link.getBoundingClientRect(), origin = nav.getBoundingClientRect();
    indicator.style.width = box.width + "px";
    indicator.style.height = box.height + "px";
    indicator.style.transform = "translate(" + (box.left-origin.left) + "px," + (box.top-origin.top) + "px)";
    nav.classList.toggle("has-indicator", box.width > 0);
  }
  if (win.ResizeObserver) new win.ResizeObserver(position).observe(nav);
  let panel;
  doc.addEventListener("admin:pagechange", event => {
    position();
    if (panel === event.target) return;
    panel = event.target;
    reveal(panel, rise, 250);
  });
  const pointer = win.matchMedia("(hover: hover) and (pointer: fine)");
  let card, bounds;
  doc.addEventListener("pointerover", event => {
    if (!pointer.matches) return;
    const next = event.target.closest?.("[data-dashboard-kpi]");
    if (next !== card) {
      card = next;
      bounds = card?.getBoundingClientRect();
    }
  });
  doc.addEventListener("pointermove", event => {
    if (!card || !pointer.matches || !card.contains(event.target)) return;
    card.style.setProperty("--spot-x", (event.clientX-bounds.left)+"px");
    card.style.setProperty("--spot-y", (event.clientY-bounds.top)+"px");
  });
  const iconSelector = "button[aria-label], summary[aria-label]";
  function addIconTitle(icon) {
    if (!icon.title && /^[×⋮…✕✖]*$/.test(icon.textContent.trim())) icon.title = icon.getAttribute("aria-label");
  }
  doc.querySelectorAll(iconSelector).forEach(addIconTitle);
  const main = doc.querySelector("main");
  if (!main) return;
  const introduced = new Set();
  const counted = new WeakSet();
  const summary = "[data-au-total], .admin-assets-stats strong";
  const observer = new win.MutationObserver(records => {
    for (const record of records) {
      const target = record.target;
      if (target.matches?.(summary) && !counted.has(target) && /^\d[\d.]*$/.test(target.textContent)) {
        counted.add(target);
        countUp(target,target.textContent.replaceAll(".",""));
      }
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1 || node.closest("[hidden]")) continue;
        for (const selector of [".av-card", ".admin-assets-card"]) {
          if (introduced.has(selector)) continue;
          const cards = node.matches(selector) ? [...target.querySelectorAll(selector)] : [...node.querySelectorAll(selector)];
          if (!cards.length) continue;
          introduced.add(selector);
          for (const item of cards) {
            reveal(item, rise, 200);
            if (selector === ".av-card") chartEntrance(item);
          }
        }
        if (node.matches(iconSelector)) addIconTitle(node);
        node.querySelectorAll(iconSelector).forEach(addIconTitle);
      }
    }
  });
  observer.observe(main, {childList:true, subtree:true});
}
