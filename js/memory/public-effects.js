import { fillMemorySnow } from "./festive-effects.js";

import { mountCurvedHeadings, mountEntryEffects } from "./presentation.js";

function mountFooterSnow(view, snow) {
  fillMemorySnow(snow, 22);
  snow.hidden = false;
  new view.IntersectionObserver(([entry]) => {
    snow.classList.toggle("memory-snow--in-view", entry.isIntersecting);
  }).observe(snow);
}

function mountLetter(view, section, reducedMotion) {
  if (section.hidden) return;
  const note = section.querySelector(".memory-public__note");
  const envelope = section.querySelector(".memory-public__envelope");
  let frame;

  function paint() {
    frame = undefined;
    const height = view.innerHeight;
    const enabled = !reducedMotion.matches && Math.max(note.offsetHeight, envelope.offsetHeight) < height * .78;
    section.dataset.animated = String(enabled);
    const opened = section.dataset.opened === "true";
    const progress = (height * .24 - section.getBoundingClientRect().top) / (height * .32);
    const reveal = opened ? 1 : envelope.matches(":focus-visible") ? 0 : Math.max(0, Math.min(1, progress));
    section.style.setProperty("--letter-reveal", reveal.toFixed(3));
    envelope.inert = enabled && reveal >= .58;
    note.inert = enabled && reveal < .58;
  }

  function schedule() {
    if (frame === undefined) frame = view.requestAnimationFrame(paint);
  }
  view.addEventListener("scroll", schedule, { passive: true });
  view.addEventListener("resize", schedule, { passive: true });
  reducedMotion.addEventListener("change", schedule);
  envelope.addEventListener("focusin", schedule);
  envelope.addEventListener("focusout", schedule);
  envelope.addEventListener("click", () => {
    section.dataset.opened = "true";
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    paint();
    note.focus({ preventScroll: true });
    note.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth" });
  });
  const observer = new view.ResizeObserver(schedule);
  observer.observe(note);
  observer.observe(envelope);
  paint();
}

function mountAlbum(view, track, dialog, reducedMotion) {
  if (track.children.length < 2) return;
  const document = track.ownerDocument;
  let inView = false;
  let finished = false;
  let startTime;
  let frame;
  const duration = 4500;

  function stop() {
    finished = true;
    if (frame !== undefined) view.cancelAnimationFrame(frame);
  }

  function sync() {
    if (finished) return;
    if (!inView || dialog.open || document.hidden || reducedMotion.matches) {
      if (startTime !== undefined) stop();
      return;
    }
    if (frame !== undefined || track.scrollLeft > 0 || track.matches(":focus-within")) return;
    const distance = Math.min(track.scrollWidth - track.clientWidth, track.firstElementChild.offsetWidth * 1.36);
    if (distance <= 1) return;
    function tick(now) {
      startTime ??= now;
      const progress = Math.min(1, (now - startTime) / duration);
      // Ease into and out of the initial glide, then leave the scroll position with the reader.
      track.scrollLeft = distance * (1 - Math.cos(Math.PI * progress)) / 2;
      if (progress < 1) frame = view.requestAnimationFrame(tick);
      else stop();
    }
    frame = view.requestAnimationFrame(tick);
  }

  new view.IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .35;
    sync();
  }, { threshold: .35 }).observe(track);
  new view.ResizeObserver(sync).observe(track);
  track.addEventListener("pointerdown", stop, { passive: true });
  track.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" && (event.movementX || event.movementY)) stop();
  }, { passive: true });
  track.addEventListener("wheel", event => {
    if (event.deltaX || event.shiftKey) stop();
  }, { passive: true });
  track.addEventListener("focusin", stop);
  document.addEventListener("visibilitychange", sync);
  reducedMotion.addEventListener("change", sync);
}

export function mountPublicMemoryEffects({ view, get }) {
  const reducedMotion = view.matchMedia("(prefers-reduced-motion: reduce)");
  const footerSnow = get("footer-snow");
  mountCurvedHeadings(view, [
    get("title"), get("cover-heading"), get("letter-title"), get("gallery-heading"),
    ...footerSnow.parentElement.querySelectorAll(".site-footer__title"),
  ]);
  mountLetter(view, get("letter"), reducedMotion);
  mountAlbum(view, get("photos"), get("dialog"), reducedMotion);
  mountEntryEffects(view, get("story").querySelectorAll(".memory-public__photo-frame, [data-memory-ornament]"));
  const gift = get("public-hero").querySelector(".memory-public__gift");
  gift.addEventListener("pointerup", event => {
    if (event.pointerType !== "mouse" && !reducedMotion.matches) gift.dataset.giftTapped = "";
  });
  gift.querySelector("img").addEventListener("animationend", () => { delete gift.dataset.giftTapped; });
  mountFooterSnow(view, footerSnow);
}
