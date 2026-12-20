(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
  const targets = document.querySelectorAll('.about-story__image, .about-story__content, .about-value-card, .about-process-card, .about-audience__content, .about-audience__image, .about-cta__content');
  // Chỉ tạo hiệu ứng khi trình duyệt theo dõi được vùng nhìn và người xem cho phép chuyển động.
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }, { threshold: 0.08 });
    targets.forEach((target, index) => { target.style.setProperty('--reveal-delay', `${(index % 4) * 70}ms`); target.classList.add('about-reveal'); observer.observe(target); });
    // Hiện nội dung còn lại khi người xem bật chế độ giảm chuyển động.
    reduced.addEventListener?.('change', event => { if (event.matches) targets.forEach(target => target.classList.add('is-visible')); });
  }
  // Dịch ảnh mở đầu theo con trỏ trên thiết bị có hỗ trợ rê chuột.
  const hero = document.querySelector('.about-hero__image');
  if (hero && window.matchMedia?.('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches && !reduced.matches) {
    hero.addEventListener('pointermove', event => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--px', `${((event.clientX-r.left)/r.width-.5)*8}px`); hero.style.setProperty('--py', `${((event.clientY-r.top)/r.height-.5)*8}px`); });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--px','0px'); hero.style.setProperty('--py','0px'); });
  }
})();
