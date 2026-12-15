export function mountMobileNavigation(guestLinks) {
  const actions = guestLinks.closest('.header-actions');
  const header = actions?.closest('.site-header__inner');
  const nav = header?.querySelector('.site-nav');
  if (!nav) return;

  const document = header.ownerDocument;
  const narrow = document.defaultView.matchMedia?.('(max-width: 767px)');
  if (!narrow) return;

  const guestPosition = guestLinks.nextElementSibling;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'icon-button mobile-navigation-toggle';
  toggle.setAttribute('aria-label', 'Menu điều hướng');
  toggle.setAttribute('aria-expanded', 'false');
  nav.id ||= 'mobile-site-navigation';
  toggle.setAttribute('aria-controls', nav.id);
  toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  actions.append(toggle);
  header.dataset.mobileNavigation = '';

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.hidden = narrow.matches && !open;
  }

  function updateLayout() {
    if (narrow.matches) {
      header.append(nav);
      nav.append(guestLinks);
    } else {
      header.insertBefore(nav, actions);
      actions.insertBefore(guestLinks, guestPosition);
    }
    setOpen(false);
  }

  toggle.addEventListener('click', () => setOpen(nav.hidden));
  nav.addEventListener('click', event => {
    if (narrow.matches && event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (narrow.matches && !toggle.contains(event.target) && !nav.contains(event.target)) setOpen(false);
  });
  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
    event.preventDefault();
    setOpen(false);
    toggle.focus();
  });
  narrow.addEventListener('change', updateLayout);
  updateLayout();
}
