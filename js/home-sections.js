// Thư mục chứa hình ảnh trang trí Giáng Sinh.
const assets = "images/product-christmas/";

// Cấu hình hình ảnh, nhãn hỗ trợ truy cập và hiệu ứng của từng vật trang trí.
const toys = {
  lantern: { image: "lantern", name: "Thắp sáng đèn Giáng Sinh", reaction: "pop" },
  bauble: { image: "bauble", name: "Lắc trái châu trang trí", reaction: "pop" },
  tree: { image: "pine-tree", name: "Tung sao từ cây thông nhỏ", reaction: "pop" }
};

// Bảng màu sử dụng cho các bóng đèn trên dây trang trí.

const garlandColors = ["#ffcf74", "#f4a9b9", "#a7daf5", "#f9e4ad", "#b7df9e"];

// Tỷ lệ điểm nối và độ cong của dây đèn.

const cordJoint = .52;
const cordDepth = [17, 15];
const firstOrnamentSlot = 1 + Math.round(Math.random());
// Các kiểu màu sắc của trái châu trang trí.
const baubleStyles = [
  [0, "#ff829c"],
  [39, "#ffd283"],
  [185, "#7dd9f6"],
  [87, "#b0df73"],
  [320, "#f3a3ca"]
];

// Tính độ cao của dây đèn tại vị trí tương ứng để tạo đường cong.
function bulbTop(position) {
  const left = position < cordJoint;
  const progress = left ? position / cordJoint : (position - cordJoint) / (1 - cordJoint);
  const depth = cordDepth[left ? 0 : 1];
  return 5 + 2 * (1 - progress) * progress * depth + (left ? progress : 1 - progress) ** 2;
}


// Tạo nút trang trí có trạng thái bật/tắt khi người dùng tương tác
function decorationButton(style, name) {
  const button = document.createElement("button");
  button.className = style;
  button.type = "button";
  button.setAttribute("aria-label", name);
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
  });
  return button;
}

// Tạo một đoạn dây đèn gồm các bóng đèn và trái châu trang trí.
function addGarlandSegment(garland, index) {
  const edge = document.createElement("div");
  edge.className = "home-garland-edge";

  const wire = decorationButton("home-garland-wire", `Đổi ánh sáng dây đèn đoạn ${index + 1}`);
  const positions = Array.from({ length: 12 }, (_, slot) => (slot + .5) / 12);
  const lights = [];
  let colorIndex = Math.floor(Math.random() * garlandColors.length);
  let ornamentIndex = 0;
  edge.append(wire);

  // Phân bố bóng đèn và trái châu theo các vị trí đã xác định.
  for (const [slot, position] of positions.entries()) {
    const x = position * 100;
    const top = bulbTop(position);
    if (slot % 4 !== firstOrnamentSlot) {
      const bulb = document.createElement("span");
      bulb.className = "home-garland-bulb";
      bulb.setAttribute("aria-hidden", "true");
      bulb.style.left = `${x}%`;
      bulb.style.top = `${top}px`;
      bulb.style.setProperty("--garland-light", garlandColors[colorIndex]);
      bulb.style.setProperty("--garland-light-delay", `-${Math.random() * 4}s`);
      bulb.style.setProperty("--garland-wake-delay", `${(index * positions.length + slot) * 21}ms`);
      colorIndex = (colorIndex + 1 + Math.floor(Math.random() * (garlandColors.length - 1))) % garlandColors.length;
      wire.append(bulb);
      lights.push({ bulb, x });
      continue;
    }

        // Tạo trái châu với màu sắc và hiệu ứng phát sáng ngẫu nhiên.
    const [hue, glow] = baubleStyles[Math.floor(Math.random() * baubleStyles.length)];
    const bauble = decorationButton("home-garland-bauble", `Đổi ánh sáng trái châu ${index * 3 + ++ornamentIndex}`);
    bauble.style.left = `${x}%`;
    bauble.style.top = `${top}px`;
    bauble.style.setProperty("--garland-bauble-hue", `${hue}deg`);
    bauble.style.setProperty("--garland-bauble-glow", glow);
    bauble.style.setProperty("--garland-bauble-delay", `-${Math.random() * 4}s`);

    const image = document.createElement("img");
    image.src = `${assets}bauble.webp`;
    image.alt = "";
    image.decoding = "async";
    bauble.append(image);
    edge.append(bauble);
  }

    // Làm sáng các bóng đèn gần vị trí con trỏ trên dây đèn.
  wire.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = wire.getBoundingClientRect();
    const position = (event.clientX - rect.left) / rect.width * 100;
    for (const { bulb, x } of lights) bulb.classList.toggle("is-lit", Math.abs(x - position) < 19);
  }, { passive: true });
  wire.addEventListener("pointerleave", () => {
    for (const { bulb } of lights) bulb.classList.remove("is-lit");
  }, { passive: true });

  garland.append(edge);
  return edge;
}

// Vẽ đường dây nối các đoạn trang trí bằng Canvas.
function mountCord(garland, edges) {
  const canvas = document.createElement("canvas");
  canvas.className = "home-garland-cord";
  canvas.setAttribute("aria-hidden", "true");
  garland.append(canvas);
  const context = canvas.getContext("2d");
  if (!context) return;

  let frame;
    // Gom các yêu cầu vẽ vào một khung hình để hạn chế vẽ lặp.
  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(paint);
  }

   // Tính kích thước và vẽ đường dây theo vị trí thực tế của các đoạn đèn.
  function paint() {
    frame = undefined;
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (!width || !height) return;

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
    context.strokeStyle = "#9b8050";
    context.lineWidth = 1.6;
    context.lineCap = "round";

     // Lấy tọa độ các đoạn dây đang hiển thị.
    const segments = edges.filter(edge => edge.getClientRects().length).map(edge => {
      const box = edge.getBoundingClientRect();
      return {
        x: box.left - bounds.left,
        end: box.right - bounds.left,
        y: box.top - bounds.top + 5
      };
    });
    if (!segments.length) return;

    const first = segments[0];
    const last = segments.at(-1);
    const left = first.x - 8;
    const right = last.end + 8;

    // Vẽ đường cong nối liền các đoạn dây đèn.
    context.beginPath();
    context.moveTo(left, first.y + 44);
    context.bezierCurveTo(left - 6, first.y + 32, left - 1, first.y + 4, first.x, first.y);

    for (const [index, { x, end, y }] of segments.entries()) {
      const length = end - x;
      context.quadraticCurveTo(x + length * cordJoint / 2, y + cordDepth[0], x + length * cordJoint, y + 1);
      context.quadraticCurveTo(x + length * (1 + cordJoint) / 2, y + cordDepth[1], end, y);
      const next = segments[index + 1];
      if (next) {
        context.quadraticCurveTo((end + next.x) / 2, (y + next.y) / 2 + 5, next.x, next.y);
      }
    }

    context.bezierCurveTo(right + 1, last.y + 4, right + 6, last.y + 32, right, last.y + 44);
    context.stroke();
  }

  // Cập nhật đường dây khi kích thước khu vực trang trí thay đổi.
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(schedule);
    observer.observe(garland);
  }
  window.addEventListener("resize", schedule, { passive: true });
  schedule();
}

// Khởi tạo dây trang trí phía trên danh mục sản phẩm.
function mountCategoryGarland(grid) {
  if (!grid) return;

  const garland = document.createElement("div");
  garland.className = "home-category-garland";
  garland.setAttribute("role", "group");
  garland.setAttribute("aria-label", "Dây trang trí Giáng Sinh");
  const edges = Array.from({ length: 4 }, (_, index) => addGarlandSegment(garland, index));
  grid.before(garland);
  mountCord(garland, edges);
  return garland;
}

// Đặt vật trang trí vào khu vực được chỉ định.
function placeToy(parent, name, slot) {
  const { image, name: label, reaction } = toys[name];
  const button = document.createElement("button");
  button.className = "home-decoration home-season-toy";
  button.type = "button";
  button.dataset.homeDecoration = reaction;
  button.style.setProperty("--toy-slot", slot);
  button.style.setProperty("--toy-rise", `${Math.round((Math.random() - .5) * 8)}px`);
  button.setAttribute("aria-label", label);
  if (name === "lantern") button.dataset.homeLantern = "";

  const art = document.createElement("img");
  art.src = `${assets}${image}.webp`;
  art.alt = "";
  art.loading = "lazy";
  art.decoding = "async";
  button.append(art);
  parent.append(button);
}

// Tạo cụm vật trang trí và phân bố vị trí để tránh tập trung một phía.
function placeRail(anchor, placement, names, container = false) {
  if (!anchor) return;
  const rail = document.createElement("div");
  rail.className = "home-ornament-rail";
  if (container) rail.classList.add("container", "home-ornament-rail--spotlight");
  // Chia vị trí theo các luồng riêng để các phần trang trí tránh dồn vào cùng một góc.
  const lanes = names.length === 1 ? [[2, 3, 5, 6]] : [[1, 2], [5, 6]];
  const staggered = Math.random() < .5 ? names : [...names].reverse();
  staggered.forEach((name, index) => {
    const choices = lanes[index];
    placeToy(rail, name, choices[Math.floor(Math.random() * choices.length)]);
  });
  anchor.insertAdjacentElement(placement, rail);
}

// Tạo lớp tuyết tương tác cho phép người dùng nhấn để làm tan tuyết.
function placeSnowControl(parent, label, origin, index) {
  const button = document.createElement("button");
  button.className = "home-snow-cap";
  button.type = "button";
  button.setAttribute("aria-label", `Làm tan tuyết ở ${label}`);
  button.dataset.snowShape = ["ridge", "shelf", "cornice", "flurry"][index % 4];
  parent.append(button);

  const remaining = [1, .74, .46, .24, 0];
  let clicks = 0;
  // Giảm lượng tuyết sau mỗi lần nhấn và xử lý tiêu điểm khi tuyết tan hết.
  button.addEventListener("click", () => {
    if (clicks === remaining.length - 1) return;

    const amount = remaining[++clicks];
    button.style.setProperty("--snow-kept", amount);
    if (amount > 0) return;

    if (document.activeElement === button) origin.focus({ preventScroll: true });
    button.tabIndex = -1;
    button.classList.add("has-melted");
  });
}

// Tạo hiệu ứng chuyển động nhẹ cho các cụm trang trí khi cuộn trang.
function mountParallax(motionPreference) {
  const sections = [...document.querySelectorAll(
    ".home-ornament-rail"
  )];
  let frame;

  // Tính độ dịch chuyển và góc xoay dựa trên vị trí khu vực trong màn hình.
  function paint() {
    frame = undefined;
    if (motionPreference.matches) return;

    const viewport = window.innerHeight;
    const positions = sections.map(section => section.getBoundingClientRect());
    sections.forEach((section, index) => {
      const { top, bottom, height } = positions[index];
      if (top > viewport || bottom < 0) return;

      const progress = (viewport - top) / (viewport + height);
      section.style.setProperty("--toy-drift", `${(13 - progress * 26).toFixed(1)}px`);
      section.style.setProperty("--toy-turn", `${(Math.sin(progress * Math.PI * 2) * 11).toFixed(1)}deg`);
    });
  }

  // Lên lịch cập nhật hiệu ứng theo khung hình trình duyệt.
  function schedule() {
    if (frame === undefined && !motionPreference.matches) frame = window.requestAnimationFrame(paint);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  motionPreference.addEventListener("change", schedule);
  schedule();
}

// Khởi tạo các hiệu ứng trang trí cho danh mục và sản phẩm nổi bật.
export function mountHomeSections(motionPreference, observeReveal) {
  const spotlight = document.querySelector(".home-spotlight");
  placeRail(spotlight, "afterend", ["lantern"], true);
  const garland = mountCategoryGarland(document.querySelector(".home-category-grid"));
  if (garland) observeReveal(garland);

   // Bọc từng danh mục trong khung riêng và thêm hiệu ứng tuyết.
  document.querySelectorAll(".home-category-grid > .home-category").forEach((link, index) => {
    const frame = document.createElement("div");
    frame.className = "home-category-frame";
    link.before(frame);
    frame.append(link);
    if (index % 4 !== 1) placeSnowControl(frame, link.textContent.trim(), link, index);
    observeReveal(frame, index);
  });


   // Bổ sung vật trang trí và theo dõi các thẻ sản phẩm nổi bật.
  const featured = document.getElementById("featured-product-list");
  if (featured) {
    placeRail(featured, "afterend", ["bauble", "tree"]);
    const seen = new WeakSet();
     // Chỉ xử lý các thẻ sản phẩm mới được thêm vào danh sách.
    const decorate = () => {
      featured.querySelectorAll(":scope > .product-card").forEach((card, index) => {
        if (seen.has(card)) return;
        seen.add(card);
        const link = card.querySelector(".product-card__title-link");
        if (link && index % 4 !== 2) placeSnowControl(card, link.textContent.trim(), link, index + 1);
        observeReveal(card, index);
      });
    };
     // Theo dõi thay đổi danh sách sản phẩm được tải động.
    new MutationObserver(decorate).observe(featured, { childList: true });
    decorate();
  }

  mountParallax(motionPreference);
}
