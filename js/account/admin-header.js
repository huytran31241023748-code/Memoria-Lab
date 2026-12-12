const displayElements = new Set(['a', 'div', 'span', 'strong', 'em', 'small', 'b', 'i', 'img', 'svg', 'g', 'path', 'circle', 'rect', 'title']);
const displayAttributes = ['class', 'alt', 'title', 'width', 'height', 'viewBox', 'fill', 'stroke', 'stroke-width', 'd', 'cx', 'cy', 'r', 'x', 'y', 'rx', 'aria-hidden', 'aria-label'];

function localResource(value, base) {
  if (!value) return null;
  const url = new URL(value, base);
  return url.origin === base.origin && ['http:', 'https:'].includes(url.protocol) ? url.href : null;
}

function copyIdentity(node, document, base) {
  if (node.nodeType === 3) return document.createTextNode(node.textContent);
  if (!displayElements.has(node.localName)) return null;
  const copy = document.createElementNS(node.namespaceURI, node.localName === 'a' ? 'span' : node.localName);
  for (const name of displayAttributes) {
    if (node.hasAttribute(name)) copy.setAttribute(name, node.getAttribute(name));
  }
  if (node.localName === 'img') {
    const src = localResource(node.getAttribute('src'), base);
    if (src) copy.setAttribute('src', src);
  }
  for (const child of node.childNodes) {
    const content = copyIdentity(child, document, base);
    if (content) copy.append(content);
  }
  return copy;
}

export async function syncAdminAccountHeader(document) {
  const header = document.querySelector('[data-admin-account-header]');
  const title = header.querySelector('.admin-header-title');
  const toggle = header.querySelector('.admin-menu-toggle');
  const base = new URL('/admin.html', document.baseURI);
  try {
    const response = await fetch('/admin.html', {
      cache: 'no-cache', redirect: 'error', signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return;
    const source = new document.defaultView.DOMParser().parseFromString(await response.text(), 'text/html');
    const sourceHeader = source.querySelector('header.admin-header') || source.querySelector('header');
    const sourceTitle = sourceHeader?.querySelector('.admin-header-title') || sourceHeader?.firstElementChild;
    const identity = sourceTitle && copyIdentity(sourceTitle, document, base);
    if (!identity?.textContent.trim() && !identity?.querySelector('img, svg')) return;
    const customStyles = document.querySelector('[data-admin-account-styles]');
    const loadedStyles = new Set([...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href));
    for (const sourceLink of source.querySelectorAll('link[rel="stylesheet"]')) {
      const href = localResource(sourceLink.getAttribute('href'), base);
      if (!href || loadedStyles.has(href) || !new URL(href).pathname.endsWith('.css')) continue;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      if (sourceLink.media) link.media = sourceLink.media;
      customStyles.before(link);
      loadedStyles.add(href);
    }
    header.className = sourceHeader.className || header.className;
    title.replaceWith(identity);
    const sourceToggle = sourceHeader.querySelector('.admin-menu-toggle');
    if (sourceToggle) toggle.className = sourceToggle.className;
  } catch {
    // Giữ header dự phòng nếu trang nguồn chưa tải được.
  }
}
