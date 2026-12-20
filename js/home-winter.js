// Nạp hiệu ứng tuyết và các thành phần tương tác trên Trang chủ.
import { fillMemorySnow } from "./memory/festive-effects.js";
import { mountHomeSections } from "./home-sections.js?v=11";
import { mountHomeProcess } from "./home-process.js?v=10";

// Các khu vực được áp dụng hiệu ứng xuất hiện khi cuộn trang.
const revealTargets = [
  ".home-hero",
  ".home-spotlight",
  ".home-categories .section-heading",
  ".featured-products__heading",
  ".home-process__content",
  ".home-printer"
];

// Tạo hiệu ứng tuyết rơi và điều chỉnh theo kích thước màn hình.

function mountSnow(motionPreference) {
  const snow = document.createElement("div");
  snow.className = "home-snowfall";
  snow.setAttribute("aria-hidden", "true");
  document.body.append(snow);

  const narrow = window.matchMedia("(max-width: 640px)");
    // Điều chỉnh số lượng bông tuyết theo thiết bị và chế độ chuyển động.
  const syncFlakes = () => fillMemorySnow(snow, motionPreference.matches ? 0 : narrow.matches ? 28 : 45);
  syncFlakes();
  narrow.addEventListener("change", syncFlakes);
  motionPreference.addEventListener("change", syncFlakes);

    // Tạm dừng hiệu ứng tuyết khi người dùng chuyển sang tab khác.
  function syncVisibility() {
    snow.classList.toggle("is-paused", document.hidden);
  }
  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();
}

// Theo dõi các khu vực đi vào hoặc rời khỏi vùng hiển thị.
function mountReveals() {
  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      target.classList.toggle("is-in-view", isIntersecting);
      if (!isIntersecting || target.classList.contains("home-snow-settled")) continue;
      target.classList.add("home-snow-settled");
    }
  }, { threshold: .14 });

    // Thiết lập độ trễ xuất hiện và đăng ký theo dõi phần tử.
  function watch(target, index = 0) {
    target.style.setProperty("--home-reveal-delay", `${index % 4 * 72}ms`);
    observer.observe(target);
  }

  document.body.classList.add("home-winter-ready");
  document.querySelectorAll(revealTargets.join(",")).forEach(target => watch(target));
  return watch;
}

// Khởi tạo hiệu ứng mùa đông và các khu vực tương tác trên Trang chủ.
export function mountHomeWinter(motionPreference) {
  mountSnow(motionPreference);
  const watch = mountReveals() ?? (() => {});
  mountHomeSections(motionPreference, watch);
  mountHomeProcess(motionPreference);
}
