// Nạp hiệu ứng mùa đông cho Trang chủ.
import { mountHomeWinter } from "./home-winter.js?v=11";

// Thư mục chứa hình ảnh trang trí Giáng sinh.
const assetRoot = "images/product-christmas/";

// Cấu hình các ảnh sản phẩm được gắn trên cây thông.

const photos = [
  { file: "sp-07.jpg", gallery: "keepsake", label: "Dải ảnh kỷ niệm QR", x: 50, y: 34, tilt: -8, width: 13, ratio: .78 },
  { file: "sp-03.jpg", gallery: "postcard", label: "Bưu thiếp ảnh 2 × 2", x: 37, y: 64, tilt: -11, width: 17, ratio: 1.12 },
  { file: "sp-05.jpg", gallery: "card", label: "Thiệp kỷ niệm cá nhân hóa", x: 63, y: 61, tilt: 10, width: 16, ratio: 1.04 }
];

// Cấu hình màu sắc và vị trí các quả châu.

const baubles = [
  { color: "vàng", x: 46, y: 22, hue: 37, light: "#ffd05a" },
  { color: "đỏ", x: 59, y: 36, hue: 0, light: "#ff667a" },
  { color: "xanh lam", x: 40, y: 41, hue: 186, light: "#76ddff" },
  { color: "xanh lá", x: 53, y: 53, hue: 82, light: "#c2ee77" },
  { color: "tím", x: 68, y: 55, hue: 268, light: "#cda0ff" },
  { color: "cam", x: 30, y: 53, hue: 21, light: "#ffba5c" },
  { color: "hồng", x: 44, y: 53, hue: 317, light: "#ffa2cb" },
  { color: "ngọc lam", x: 74, y: 76, hue: 150, light: "#78f4d0" },
  { color: "đồng", x: 25, y: 72, hue: 29, light: "#ffce84" }
];

// Tọa độ các bóng đèn trang trí trên cây thông.

const lightRows = [
  [[48, 19], [53, 21], [55, 25], [44, 27], [43, 31], [56, 31], [58, 41], [48, 42]],
  [[36, 45], [40, 46], [44, 47], [49, 48], [56, 46], [62, 46], [64, 49], [62, 52], [58, 54]],
  [[32, 51], [28, 58], [32, 58], [40, 56], [44, 57], [47, 58], [50, 58], [54, 59], [59, 58], [64, 57], [70, 59]],
  [[22, 67], [26, 65], [28, 69], [43, 67], [48, 65], [53, 65], [56, 68], [71, 65], [74, 67], [77, 71], [72, 71]],
  [[21, 75], [24, 72], [30, 76], [34, 75], [38, 77], [41, 74], [49, 75], [60, 75], [65, 76], [69, 77], [75, 81], [79, 79]],
  [[22, 80], [27, 82], [32, 80], [38, 83], [67, 83], [71, 85], [77, 84]]
];

// Bảng màu và thiết lập nhận diện chế độ giảm chuyển động.
const lightColors = ["#ffce69", "#ffb9cb", "#fff5d4", "#8cddff", "#d0eea5"];
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

// Thiết lập vị trí phần tử bằng tọa độ phần trăm.
function place(element, x, y) {
  element.style.setProperty("--x", `${x}%`);
  element.style.setProperty("--y", `${y}%`);
}

// Tạo nút trang trí có hình ảnh và nhãn hỗ trợ truy cập.
function ornamentButton(style, file, label, x, y) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `home-tree__ornament ${style}`;
  button.setAttribute("aria-label", label);
  place(button, x, y);

  const image = document.createElement("img");
  image.src = assetRoot + file;
  image.alt = "";
  image.decoding = "async";
  button.append(image);
  return button;
}

// Chạy hiệu ứng chuyển động và ngăn phần tử bị kích hoạt liên tục.
function animateOrnament(button, frames, duration, recoveryTime) {
  if (button.classList.contains("is-moving")) return null;

  const reduced = motionPreference.matches;
  button.classList.add("is-moving");
  const play = button.animate(
    reduced ? [{ opacity: 1 }, { opacity: .4 }, { opacity: 1 }] : frames,
    { duration: reduced ? 180 : duration, fill: "forwards" }
  );
  play.onfinish = () => {
    window.setTimeout(() => {
      play.cancel();
      button.classList.remove("is-moving");
      if (!reduced) button.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 });
    }, reduced ? 0 : recoveryTime);
  };
  return play;
}

// Tạo phần tử hiệu ứng tại vị trí và màu sắc được chỉ định.

function makeEffect(scene, style, x, y, color) {
  const effect = document.createElement("span");
  effect.className = style;
  effect.setAttribute("aria-hidden", "true");
  effect.style.left = `${x}px`;
  effect.style.top = `${y}px`;
  effect.style.setProperty("--effect-color", color);
  scene.append(effect);
  return effect;
}

// Tạo hiệu ứng các hạt sáng tỏa ra khi tương tác.
function scatter(scene, x, y, color, { count = 8, delay = 0, lift = 1 } = {}) {
  if (motionPreference.matches) return;

  for (let index = 0; index < count; index++) {
    const spark = makeEffect(scene, "home-spark", x, y, color);
    const angle = (index + Math.random() * .62) * 2 * Math.PI / count;
    const reach = 22 + Math.random() * 58;
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach - 15 * lift;
    spark.style.setProperty("--spark-size", `${5 + Math.random() * 8}px`);
    const flicker = spark.animate([
      { transform: "translate(0, 0) scale(.25)", opacity: 0, offset: 0 },
      { transform: `translate(${dx * .57}px, ${dy * .63}px) scale(1) rotate(40deg)`, opacity: .95, offset: .25 },
      { transform: `translate(${dx}px, ${dy + 37}px) scale(.18) rotate(165deg)`, opacity: 0 }
    ], { duration: 465 + Math.random() * 300, delay: delay + Math.random() * 80 });
    flicker.onfinish = flicker.oncancel = () => spark.remove();
  }
}

// Khởi tạo bóng đèn và điều khiển ánh sáng theo vị trí con trỏ.
function mountLights(tree) {
  const lights = lightRows.flat().map(([x, y], index) => {
    const bulb = document.createElement("span");
    bulb.className = "home-tree__light";
    bulb.setAttribute("aria-hidden", "true");
    bulb.style.setProperty("--light", lightColors[index % lightColors.length]);
    bulb.style.setProperty("--bulb-delay", `-${index * .43 % 8}s`);
    bulb.style.setProperty("--bulb-size", `${.9 + index % 4 * .19}%`);
    place(bulb, x, y);
    tree.append(bulb);
    return { x, y, bulb };
  });

    // Bật sáng các bóng đèn và quả châu gần vị trí tương tác.
  function illuminate(x, y) {
    for (const light of lights) {
      light.bulb.classList.toggle("is-lit", Math.hypot(light.x - x, light.y - y) < 14);
    }
    for (const bauble of tree.querySelectorAll(".home-tree__bauble")) {
      const cx = parseFloat(bauble.style.getPropertyValue("--x"));
      const cy = parseFloat(bauble.style.getPropertyValue("--y"));
      bauble.classList.toggle("is-lit", Math.hypot(cx - x, cy - y) < 13);
    }
  }

    // Chuyển tọa độ con trỏ thành tọa độ phần trăm trên cây thông.
  function illuminateAtPointer(event) {
    const bounds = tree.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * 100;
    const y = (event.clientY - bounds.top) / bounds.height * 100;
    illuminate(x, y);
  }

  let lightTimer;
  tree.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "touch") illuminateAtPointer(event);
  }, { passive: true });
  tree.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") illuminate(-100, -100);
  }, { passive: true });
  tree.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    illuminateAtPointer(event);
    window.clearTimeout(lightTimer);
    lightTimer = window.setTimeout(() => illuminate(-100, -100), 1100);
  }, { passive: true });
}

// Hiển thị ảnh sản phẩm trong hộp thoại xem ảnh lớn.
function showPhoto(dialog, source, label) {
  dialog.querySelector(".home-photo-dialog__image").src = source;
  dialog.querySelector("figcaption").textContent = label;
  dialog.showModal();
}

// Gắn các ảnh sản phẩm lên cây thông và mở ảnh chi tiết khi nhấn.
function mountPhotos(tree, dialog) {
  for (const photo of photos) {
    const button = ornamentButton("home-tree__photo", photo.file, `Xem ảnh: ${photo.label}`, photo.x, photo.y);
    button.style.setProperty("--tilt", `${photo.tilt}deg`);
    button.style.setProperty("--photo-width", `${photo.width}%`);
    button.style.setProperty("--photo-ratio", photo.ratio);
    button.addEventListener("click", () => {
      showPhoto(dialog, `images/products/gallery/${photo.gallery}-overview.webp`, photo.label);
    });
    tree.append(button);
  }
}

// Tạo các quả châu và hiệu ứng rơi, phát sáng khi người dùng nhấn.

function mountBaubles(tree) {
  for (const [index, bauble] of baubles.entries()) {
    const button = ornamentButton("home-tree__bauble", "bauble.webp", `Thả trái châu ${bauble.color}`, bauble.x, bauble.y);
    button.style.setProperty("--hue", `${bauble.hue}deg`);
    button.style.setProperty("--gem-light", bauble.light);
    button.style.setProperty("--spark-delay", `-${index * 1.17 % 5}s`);
    button.addEventListener("click", () => {
      const fall = tree.clientHeight * (.94 - bauble.y / 100);
      const drift = bauble.x < 50 ? -17 : 17;
      const motion = animateOrnament(button, [
        { transform: "translate(0, 0) rotate(0deg)", offset: 0, easing: "cubic-bezier(.56,0,.9,.58)" },
        { transform: `translate(${drift}px, ${fall}px) rotate(39deg)`, offset: .64, easing: "ease-out" },
        { transform: `translate(${drift * 1.15}px, ${fall - 15}px) rotate(57deg)`, offset: .78, easing: "ease-in" },
        { transform: `translate(${drift * 1.4}px, ${fall}px) rotate(89deg)`, opacity: 1, offset: .89 },
        { transform: `translate(${drift * 1.5}px, ${fall}px) rotate(112deg)`, opacity: 0, offset: 1 }
      ], 920, 650);
      if (motion) scatter(tree, tree.clientWidth * bauble.x / 100 + drift, tree.clientHeight * .94, bauble.light, { delay: 550, count: 5 });
    });
    tree.append(button);
  }
}

// Tạo ngôi sao trên đỉnh cây thông với hiệu ứng bay lên khi nhấn.
function mountStar(tree) {
  const star = ornamentButton("home-tree__star", "star.webp", "Cho ngôi sao bay lên", 50, 10);
  star.addEventListener("click", () => {
    const distance = Math.min(180, Math.max(95, tree.clientHeight * .27));
    const shift = Math.min(110, tree.clientWidth * .22);
    const motion = animateOrnament(star, [
      { transform: "translate(0, 0) scale(1) rotate(0deg)", offset: 0, easing: "ease-out" },
      { transform: "translate(-8px, 9px) scale(1.13) rotate(-8deg)", offset: .27, easing: "cubic-bezier(.65,.02,.86,.45)" },
      { transform: `translate(${shift * .75}px, -${distance * .66}px) scale(.73) rotate(30deg)`, opacity: 1, offset: .77 },
      { transform: `translate(${shift}px, -${distance}px) scale(.12) rotate(67deg)`, opacity: 0, offset: .9 },
      { transform: `translate(${shift}px, -${distance}px) scale(.06) rotate(70deg)`, opacity: 0, offset: 1 }
    ], 660, 1700);
    if (!motion || motionPreference.matches) return;

    const x = tree.clientWidth * .5;
    const y = tree.clientHeight * .1;
    const gold = "#ffcd61";
    const tail = makeEffect(tree, "home-star-tail", x, y, gold);
    const trail = tail.animate([
      { transform: "translate(0, 0) rotate(32deg) scaleY(.15)", opacity: 0, offset: 0 },
      { transform: `translate(${shift * .29}px, -${distance * .25}px) rotate(32deg) scaleY(.6)`, opacity: .5, offset: .54 },
      { transform: `translate(${shift * .75}px, -${distance * .66}px) rotate(32deg) scaleY(1)`, opacity: 1, offset: .77 },
      { transform: `translate(${shift}px, -${distance}px) rotate(32deg) scaleY(.08)`, opacity: 0 }
    ], { duration: 675 });
    trail.onfinish = trail.oncancel = () => tail.remove();
    scatter(tree, x + shift, y - distance, gold, { count: 11, delay: 510, lift: 0 });
  });
  tree.append(star);
}

// Cấu hình màu sắc và các trạng thái chuyển động cho từng kiểu trang trí.

const decorations = {
  gift: { color: "#edbb57", peaks: ["scale(1.17, .9)", "translateY(-8px) rotate(-7deg) scale(.98, 1.09)", "rotate(4deg)"] },
  snowman: { color: "#a5e4ff", peaks: ["translateY(0) scale(1.08, .88)", "translateY(-25px) rotate(-12deg)", "translateY(-5px) rotate(7deg)"] },
  bells: { color: "#ffcb63", peaks: ["rotate(-26deg)", "rotate(21deg)", "rotate(-10deg)"] },
  pop: { color: "#edb954", peaks: ["scale(.89, 1.14)", "translateY(-8px) rotate(-12deg) scale(1.15)", "rotate(9deg)"] },
  orbit: { color: "#ffd878", peaks: ["rotate(-15deg) translateY(-6px)", "rotate(12deg)", "rotate(-6deg)"] }
};

// Tạo hiệu ứng các hạt sáng chuyển động theo quỹ đạo quanh điểm tương tác.
function orbit(scene, x, y, color) {
  const direction = Math.random() > .5 ? 1 : -1;
  const turns = (2.1 + Math.random() * .65) * 2 * Math.PI;
  const start = Math.random() * 2 * Math.PI;
  const radius = 18 + Math.random() * 9;
  const escape = Math.floor(Math.random() * 3);

  for (let index = 0; index < 3; index++) {
    const spark = makeEffect(scene, "home-spark home-spark--orbit", x, y, color);
    const phase = start + index * 2 * Math.PI / 3;
    const frames = Array.from({ length: 46 }, (_, step) => {
      const t = step / 45;
      const release = index === escape ? Math.max(0, (t - .74) / .26) : 0;
      const angle = phase + direction * turns * (1 - (1 - Math.min(t, index === escape ? .74 : 1)) ** 1.6);
      const depth = (1 + Math.sin(angle)) / 2;
      const dx = Math.cos(angle) * radius - Math.sin(angle) * release * 30;
      const dy = Math.sin(angle) * 8 - 20 * release + 39 * release ** 2;
      return {
        transform: `translate(${dx}px, ${dy}px) rotate(${angle * 24}deg) scale(${.73 + depth * .3})`,
        opacity: Math.min(t * 10, (1 - t) * 4, .7 + depth * .3)
      };
    });
    const flight = spark.animate(frames, { duration: 1530 });
    flight.onfinish = flight.oncancel = () => spark.remove();
  }
}

// Xử lý tương tác với các vật trang trí trong khu vực chính của Trang chủ.
function mountDecorations() {
  const reactions = new WeakMap();
  document.querySelector("main").addEventListener("click", (event) => {
    const button = event.target.closest("[data-home-decoration]");
    if (!button || reactions.get(button)?.playState === "running") return;

    const type = button.dataset.homeDecoration;
    const { color, peaks } = decorations[type];
    const art = button.querySelector("img");
    if (motionPreference.matches) {
      reactions.set(button, art.animate([{ opacity: 1 }, { opacity: .58 }, { opacity: 1 }], 200));
      return;
    }

    const scene = button.parentElement;
    const box = button.getBoundingClientRect();
    const field = scene.getBoundingClientRect();
    const x = box.left + box.width / 2 - field.left;
    const y = box.top + box.height * (type === "orbit" ? .25 : .43) - field.top;
    const reaction = art.animate(["none", ...peaks, "none"].map(transform => ({ transform })), {
      duration: type === "orbit" ? 1280 : 640,
      easing: "ease-in-out"
    });
    reactions.set(button, reaction);
    button.classList.add("is-reacting");
    reaction.onfinish = reaction.oncancel = () => button.classList.remove("is-reacting");

    if (type === "orbit") orbit(scene, x, y, color);
    else scatter(scene, x, y, color, { count: 9, delay: 60 });
  });
}


// Khởi tạo các thành phần trang trí khi cây thông và hộp thoại ảnh tồn tại.
const tree = document.querySelector("[data-home-tree]");
const photoDialog = document.getElementById("home-photo-dialog");

if (tree && photoDialog) {
  mountStar(tree);
  mountPhotos(tree, photoDialog);
  mountBaubles(tree);
  mountLights(tree);
  mountDecorations();
  mountHomeWinter(motionPreference);
}
