import { fillMemorySnow } from "./memory/festive-effects.js";
import { mountHomeSections } from "./home-sections.js?v=11";
import { mountHomeProcess } from "./home-process.js?v=10";

const revealTargets = [
  ".home-hero",
  ".home-spotlight",
  ".home-categories .section-heading",
  ".featured-products__heading",
  ".home-process__content",
  ".home-printer"
];

function mountSnow(motionPreference) {
  const snow = document.createElement("div");
  snow.className = "home-snowfall";
  snow.setAttribute("aria-hidden", "true");
  document.body.append(snow);

  const narrow = window.matchMedia("(max-width: 640px)");
  const syncFlakes = () => fillMemorySnow(snow, motionPreference.matches ? 0 : narrow.matches ? 28 : 45);
  syncFlakes();
  narrow.addEventListener("change", syncFlakes);
  motionPreference.addEventListener("change", syncFlakes);

  function syncVisibility() {
    snow.classList.toggle("is-paused", document.hidden);
  }
  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();
}

function mountReveals() {
  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      target.classList.toggle("is-in-view", isIntersecting);
      if (!isIntersecting || target.classList.contains("home-snow-settled")) continue;
      target.classList.add("home-snow-settled");
    }
  }, { threshold: .14 });

  function watch(target, index = 0) {
    target.style.setProperty("--home-reveal-delay", `${index % 4 * 72}ms`);
    observer.observe(target);
  }

  document.body.classList.add("home-winter-ready");
  document.querySelectorAll(revealTargets.join(",")).forEach(target => watch(target));
  return watch;
}

export function mountHomeWinter(motionPreference) {
  mountSnow(motionPreference);
  const watch = mountReveals() ?? (() => {});
  mountHomeSections(motionPreference, watch);
  mountHomeProcess(motionPreference);
}
