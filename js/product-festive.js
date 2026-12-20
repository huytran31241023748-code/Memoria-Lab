// Hiệu ứng Giáng sinh trên catalog/chi tiết: bố trí vật trang trí, phản ứng sao và quỹ đạo tương tác.
import { mountCatalogFrost } from "./product-frost.js?v=detail-20261212";

const header = document.querySelector(".site-header");
const main = document.querySelector("main");
const productList = document.getElementById("product-list");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const gridToys = [
  { image: "gingerbread", label: "Bánh gừng", motion: "burst" },
  { image: "teddy", label: "Gấu bông", motion: "orbit" },
  { image: "stocking", label: "Tất Giáng sinh", motion: "burst" },
  { image: "bells", label: "Chuông Giáng sinh", motion: "burst" },
  { image: "pine-tree", label: "Cây thông nhỏ", motion: "burst" },
  { image: "bauble", label: "Quả châu nhỏ", motion: "burst" },
  { image: "candy-cane", label: "Kẹo gậy", motion: "burst" },
  { image: "lantern", label: "Đèn Giáng sinh", motion: "burst" },
  { image: "holly", label: "Nhành lá Giáng sinh", motion: "burst" }
];

const between = (min, max) => min + Math.random() * (max - min);
const photoSlots = ["edge-left", "edge-right", "photo-top"];
const toyReactions = new WeakMap();
let previousColumns = 0;

// sizeHero: xử lý một bước riêng của module giao diện.
function sizeHero() {
  document.documentElement.style.setProperty("--catalog-header-height", `${header.offsetHeight}px`);
}

// placeToy: xử lý một bước riêng của module giao diện.
function placeToy(card, slot, { image, label, motion }, idle) {
  const toy = document.createElement("button");
  toy.type = "button";
  toy.className = `catalog-toy catalog-grid-toy catalog-grid-toy--${slot}`;
  if (idle) toy.classList.add("catalog-toy--idle");
  toy.dataset.catalogToy = motion;
  toy.setAttribute("aria-label", label);
  toy.style.setProperty("--toy-offset", `${Math.round(between(-6, 6))}px`);
  toy.style.setProperty("--toy-tilt", `${Math.round(between(-13, 13))}deg`);
  toy.style.setProperty("--toy-depth", between(.16, .88).toFixed(2));
  toy.style.setProperty("--toy-edge", `${Math.round(slot === "seam" ? between(78, 116) : between(24, 76))}%`);

  const art = document.createElement("img");
  art.src = `images/product-christmas/${image}.webp`;
  art.alt = "";
  art.loading = "lazy";
  toy.append(art);
  card.append(toy);
}

// decorateProductGrid: bố trí vật trang trí theo số cột hiện tại.
function decorateProductGrid(force = false) {
  const columns = getComputedStyle(productList).gridTemplateColumns.split(" ").length;
  if (columns === previousColumns && !force) return;
  previousColumns = columns;

  const cards = [...productList.querySelectorAll(":scope > .product-card")];
  productList.querySelectorAll(".catalog-grid-toy").forEach(toy => toy.remove());
  let toyIndex = Math.floor(between(0, gridToys.length));
  let slotIndex = Math.floor(between(0, photoSlots.length));
  const extraMobileRow = Math.floor(between(0, 2));
  const addToy = (card, slot) => {
    placeToy(card, slot, gridToys[toyIndex % gridToys.length], toyIndex % 2 === 0);
    toyIndex++;
  };

  for (let rowStart = 0; rowStart < cards.length; rowStart += columns) {
    const row = cards.slice(rowStart, rowStart + columns);
    const available = [...row];
    const addPhotoToy = card => {
      addToy(card, photoSlots[slotIndex % photoSlots.length]);
      slotIndex++;
      available.splice(available.indexOf(card), 1);
    };
    for (let pairStart = 0; pairStart < row.length; pairStart += 2) {
      const card = row[pairStart + Math.floor(between(0, Math.min(2, row.length - pairStart)))];
      addPhotoToy(card);
    }

    const addExtra = row.length > 2 || row.length === 2 && rowStart / columns % 2 === extraMobileRow;
    if (addExtra) {
      addPhotoToy(available[Math.floor(between(0, available.length))]);
    }

    const nextRowSize = cards.length - rowStart - columns;
    const seamCount = Math.min(columns - 1, nextRowSize);
    if (seamCount > 0) {
      const seam = Math.floor(between(0, seamCount));
      addToy(row[seam], "seam");
    }
  }
}

if (productList) {
  new ResizeObserver(sizeHero).observe(header);
  sizeHero();
  const refreshFrost = mountCatalogFrost(header);
  new MutationObserver(() => {
    decorateProductGrid(true);
    refreshFrost();
  }).observe(productList, { childList: true });
  new ResizeObserver(() => decorateProductGrid()).observe(productList);
  decorateProductGrid(true);
} else if (document.querySelector("[data-detail-frost]")) {
  const detail = document.querySelector(".product-detail");
  const refreshFrost = mountCatalogFrost(header, "[data-detail-frost]");
  const observer = new MutationObserver(() => {
    if (detail.hidden) return;
    refreshFrost();
    observer.disconnect();
  });
  if (detail.hidden) observer.observe(detail, { attributes: true, attributeFilter: ["hidden"] });
}

// scatterStars: tạo chuyển động sao bắn ra.
function scatterStars(stars) {
  return stars.map((star, index) => {
    const size = between(5, 12);
    const angle = -2.85 + (index + between(.1, .9)) * 2.55 / stars.length;
    const speed = between(70, 141);
    const spin = between(-510, 510);
    const duration = between(.68, 1.08);
    const delay = index === 0 ? 0 : between(0, 90);
    const velocityX = Math.cos(angle) * speed;
    const velocityY = Math.sin(angle) * speed;
    star.style.setProperty("--star-size", `${size}px`);

    if (reducedMotion.matches || typeof star.animate !== "function") {
      star.style.transform = `translate(${Math.cos(angle) * 22}px, ${Math.sin(angle) * 22}px)`;
      return 550;
    }

    const frames = Array.from({ length: 10 }, (_, step) => {
      const progress = step / 9;
      const time = progress * duration;
      const x = velocityX * time;
      const y = velocityY * time + 151 * time ** 2;
      const opacity = Math.min(1, .72 + progress * 4, (1 - progress) * 3.5);
      return {
        transform: `translate(${x}px, ${y}px) rotate(${spin * time}deg) scale(${1 - progress * .37})`,
        opacity
      };
    });
    star.animate(frames, { duration: duration * 1000, delay, fill: "both" });
    return duration * 1000 + delay;
  });
}

// orbitStars: tạo chuyển động quỹ đạo của vật trang trí.
function orbitStars(toy, stars) {
  const art = toy.querySelector("img");
  if (reducedMotion.matches || typeof art.animate !== "function") return 630;

  const duration = between(1420, 1780);
  const direction = Math.random() < .5 ? -1 : 1;
  const fullTurn = Math.PI * 2;
  const turns = between(2.25, 2.8) * fullTurn;
  const startingAngle = between(0, fullTurn);
  const radius = Math.max(17, Math.min(33, toy.offsetWidth * .35));
  const tilt = between(-.19, .19);
  const escapeIndex = Math.floor(between(0, stars.length));
  const lean = direction * between(8, 13);

  toyReactions.get(toy)?.cancel();
  const reaction = art.animate([
    { transform: "rotate(0) translateY(0)", offset: 0 },
    { transform: `rotate(${lean}deg) translateY(-4px)`, offset: .13 },
    { transform: `rotate(${-lean * .74}deg) translateY(1px)`, offset: .32 },
    { transform: `rotate(${lean * .43}deg)`, offset: .53 },
    { transform: `rotate(${-lean * .2}deg)`, offset: .7 },
    { transform: "rotate(0) translateY(0)", offset: 1 }
  ], { duration: duration * .88, easing: "ease-out" });
  toyReactions.set(toy, reaction);

  stars.forEach((star, index) => {
    const phase = startingAngle + index * fullTurn / stars.length + between(-.16, .16);
    const height = radius * between(.27, .39);
    const release = index === escapeIndex ? between(.72, .83) : 1;
    const escapeDistance = between(15, 27);
    const radiusVariation = between(1.7, 3.9);
    star.style.setProperty("--star-size", `${between(8, 11.5)}px`);

    const frames = Array.from({ length: 70 }, (_, step) => {
      const progress = step / 69;
      const orbitProgress = Math.min(progress, release);
      const angle = phase + direction * turns * (1 - (1 - orbitProgress) ** 1.6);
      const depth = (Math.sin(angle) + 1) / 2;
      const rim = radius + Math.sin(angle * 1.75 + phase) * radiusVariation;
      const exit = release < 1 ? Math.max(0, (progress - release) / (1 - release)) : 0;
      const x = Math.cos(angle) * rim - Math.sin(angle) * direction * escapeDistance * exit;
      const y = -11 + Math.sin(angle) * height + Math.cos(angle) * radius * tilt - 17 * exit + 29 * exit ** 2;
      const size = .67 + depth * .44 - exit * .19;
      return {
        transform: `translate(${x}px, ${y}px) rotate(${angle * 27 + exit * 90}deg) scale(${size})`,
        opacity: Math.min(1, progress * 12, (1 - progress) * (release < 1 ? 6 : 4)) * (.52 + depth * .48)
      };
    });
    star.animate(frames, { duration, fill: "both" });
  });
  return duration;
}

main.addEventListener("click", event => {
  const toy = event.target.closest("[data-catalog-toy]");
  if (!toy) return;

  toy.querySelector(".catalog-toy__effect")?.remove();
  const effect = document.createElement("span");
  effect.className = `catalog-toy__effect catalog-toy__effect--${toy.dataset.catalogToy}`;
  effect.setAttribute("aria-hidden", "true");

  const orbit = toy.dataset.catalogToy === "orbit";
  const stars = Array.from({ length: orbit ? 3 : 8 }, () => document.createElement("i"));
  effect.append(...stars);
  toy.append(effect);
  const duration = orbit ? orbitStars(toy, stars) : Math.max(...scatterStars(stars));
  window.setTimeout(() => effect.remove(), duration);
});
