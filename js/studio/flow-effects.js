(() => {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("studio-flow-enter");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.18 });

  for (const section of document.querySelectorAll("[data-studio-reveal]")) observer.observe(section);
})();
