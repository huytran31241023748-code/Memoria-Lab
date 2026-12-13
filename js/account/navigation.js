// Chỉ giữ đích đã tồn tại trong website. Đích không cấp quyền đọc dữ liệu.
const destinations = new Set([
  '/index.html', '/products.html', '/cart.html', '/about.html', '/contact.html', '/account.html', '/memory-edit.html', '/memory.html',
  '/product-detail.html', '/studio-select.html', '/studio.html', '/studio-preview.html', '/photobooth.html', '/admin.html', '/admin-account.html', '/review.html',
  ...Array.from({ length: 7 }, (_, i) => `/product-detail-0${i + 2}.html`),
]);

export function safeReturnPath(value, base) {
  if (typeof value !== 'string' || !value || /[\\\p{Cc}]/u.test(value)) return null;
  try {
    const url = new URL(value, base);
    if (url.origin !== new URL(base).origin || url.username || url.password || !destinations.has(url.pathname)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return null; }
}

export function loginDestination(role, value, base) {
  const next = safeReturnPath(value, base);
  const adminPage = next && /^\/admin(?:-account)?\.html(?:[?#]|$)/.test(next);
  if (role === 'admin') return adminPage ? next : '/admin.html';
  return next && !adminPage ? next : '/index.html';
}

export function mountAuthNavigation(document, location) {
  const next = safeReturnPath(new URL(location.href).searchParams.get('next'), location.href);
  for (const link of document.querySelectorAll('[data-auth-link]')) {
    if (next) {
      const target = new URL(link.getAttribute('href'), location.href);
      target.searchParams.set('next', next);
      link.setAttribute('href', `${target.pathname}${target.search}`);
    }
  }
  return next || '/index.html';
}
