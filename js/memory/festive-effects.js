// The original locomotive and three wagon styles from the team's Figma asset.
const sprites = [
  { x: 0, y: 446, width: 107, height: 98 },
  { x: 108, y: 480, width: 61, height: 64 },
  { x: 175, y: 480, width: 64, height: 64 },
  { x: 243, y: 480, width: 63, height: 64 },
];

function trainLayout(width) {
  const scale = Math.min(.7, width / 890);
  let length = 0;
  const pieces = Array.from({ length: 5 }, (_, index) => {
    const sprite = index === 0 ? sprites[0] : sprites[1 + (index - 1) % 3];
    const offset = length + sprite.width * scale / 2;
    length += (sprite.width + 8) * scale;
    return { sprite, offset };
  });
  return { scale, pieces, length };
}

function drawTrain(context, image, width, height, time, layout) {
  context.clearRect(0, 0, width, height);
  const { scale, pieces, length } = layout;
  const margin = 52;
  const travel = width + length + margin * 2;
  const travelTime = travel / Math.min(190, 76 + width * .075) * 1000;
  const cycle = travelTime + 950;
  const trip = Math.floor(time / cycle);
  const progress = (time % cycle) / travelTime;
  if (progress >= 1) return;

  const direction = trip % 2 === 0 ? 1 : -1;
  const start = direction === 1 ? -margin : width + margin;
  const front = start + direction * progress * travel;
  const lanes = [.82, .62, .94];
  const y = height * lanes[trip % lanes.length];
  const waveY = x => y + Math.sin(x / Math.max(58, width * .15)) * 4;
  for (const { sprite, offset } of pieces) {
    const x = front - direction * offset;
    context.save();
    context.translate(x, waveY(x));
    context.rotate(Math.cos(x / Math.max(58, width * .15)) * .05);
    context.scale(-direction * scale, scale);
    context.drawImage(image, sprite.x, sprite.y, sprite.width, sprite.height, -sprite.width / 2, -sprite.height, sprite.width, sprite.height);
    context.restore();
  }

  for (let index = 0; index < 3; index++) {
    const age = (time / 1600 + index / 3) % 1;
    const radius = 1.5 + age * 4;
    context.beginPath();
    context.fillStyle = `rgba(255, 252, 245, ${.68 * (1 - age)})`;
    context.ellipse(front - direction * (12 * scale + age * 24), waveY(front) - 73 * scale - age * 16, radius * 1.2, radius, 0, 0, 2 * Math.PI);
    context.fill();
  }
}

export function fillMemorySnow(container, amount) {
  const fragment = container.ownerDocument.createDocumentFragment();
  for (let index = 0; index < amount; index++) {
    const flake = container.ownerDocument.createElement("i");
    flake.className = "memory-flake";
    flake.style.setProperty("--snow-x", `${(index * 41.7 + 4) % 100}%`);
    const depth = index % 3;
    flake.style.setProperty("--snow-size", `${6 + depth * 4 + index % 3}px`);
    flake.style.setProperty("--snow-duration", `${16 - depth * 3 + index % 6}s`);
    flake.style.setProperty("--snow-delay", `-${(index * 1.37) % 18}s`);
    flake.style.setProperty("--snow-drift", `${index % 2 ? 32 + index % 35 : -29 - index % 35}px`);
    flake.style.setProperty("--snow-blur", `${[.15, 0, .55][depth]}px`);
    flake.style.setProperty("--snow-opacity", String([.5, .82, .67][depth]));
    flake.style.setProperty("--snow-turn", `${index % 2 ? 160 + index * 3 : -162 - index * 2}deg`);
    fragment.append(flake);
  }
  container.replaceChildren(fragment);
}

export function mountMemoryFestiveEffects(document) {
  const view = document.defaultView;
  const canvas = document.getElementById("memory-train");
  const snow = document.getElementById("memory-snow");
  const toggle = document.getElementById("memory-motion");
  const context = canvas?.getContext("2d");
  if (!view || !context || !snow || !toggle) return;

  const image = new view.Image();
  image.src = canvas.dataset.art;
  let ready = false;
  const reducedMotion = view.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = view.matchMedia("(max-width: 599px)");
  const hero = canvas.closest(".memory-hero-stage");
  let paused = false;
  let inView = false;
  let animationFrame;
  let previousTime;
  let elapsed = 0;
  let width = 0;
  let height = 0;
  let layout;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const density = Math.min(2, view.devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    layout = trainLayout(width);
  }

  function tick(time) {
    elapsed += previousTime === undefined ? 0 : Math.min(time - previousTime, 48);
    previousTime = time;
    if (width > 0 && height > 0) drawTrain(context, image, width, height, elapsed, layout);
    animationFrame = view.requestAnimationFrame(tick);
  }

  function sync() {
    const enabled = !reducedMotion.matches && !paused && !document.hidden;
    const running = enabled && inView && ready;
    toggle.hidden = reducedMotion.matches;
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.title = paused ? "Bật lại hiệu ứng" : "Tạm dừng hiệu ứng";
    document.body.classList.toggle("memory-effects-on", enabled);
    if (running && animationFrame === undefined) {
      animationFrame = view.requestAnimationFrame(tick);
    } else if (!running && animationFrame !== undefined) {
      view.cancelAnimationFrame(animationFrame);
      animationFrame = previousTime = undefined;
      context.clearRect(0, 0, width, height);
    }
  }

  function prepareSnow() {
    fillMemorySnow(snow, reducedMotion.matches ? 0 : narrow.matches ? 24 : 40);
    sync();
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    sync();
  });
  reducedMotion.addEventListener("change", prepareSnow);
  narrow.addEventListener("change", prepareSnow);
  document.addEventListener("visibilitychange", sync);
  new view.ResizeObserver(resize).observe(canvas);
  new view.IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(hero);
  resize();
  image.decode().then(() => {
    ready = true;
    sync();
  }).catch(() => {
    // Keep snowfall and the editor available if the decoration cannot load.
  });
  prepareSnow();
}
