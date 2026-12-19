// Chỉ thêm hiệu ứng khi trình duyệt hỗ trợ quan sát vùng nhìn và không bật giảm chuyển động.
(() => {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Gắn hiệu ứng một lần khi từng khu vực lần đầu đi vào màn hình.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("studio-flow-enter");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.18 });

  for (const section of document.querySelectorAll("[data-studio-reveal]")) observer.observe(section);
})();
