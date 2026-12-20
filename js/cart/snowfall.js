import { fillMemorySnow } from "../memory/festive-effects.js";

const snow = document.createElement("div");
snow.className = "cart-snowfall";
snow.setAttribute("aria-hidden", "true");
document.body.append(snow);

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrow = window.matchMedia("(max-width: 640px)");
// Số bông tuyết thay đổi theo chiều rộng và tùy chọn giảm chuyển động. Đồng thời tạm dừng khi thẻ bị ẩn.
function syncSnow() {
  fillMemorySnow(snow, reduced.matches ? 0 : narrow.matches ? 28 : 45);
}
function syncVisibility() {
  snow.classList.toggle("is-paused", document.hidden);
}
reduced.addEventListener("change", syncSnow);
narrow.addEventListener("change", syncSnow);
document.addEventListener("visibilitychange", syncVisibility);
syncSnow();
syncVisibility();
