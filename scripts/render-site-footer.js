const fs = require('node:fs');
const path = require('node:path');

const marker = '<div data-site-footer></div>';

// Vercel và server local dùng chung một bản chân trang.
function createSiteFooterRenderer(root) {
  let footer;
  return function renderSiteFooter(html, page) {
    if (!html.includes(marker)) return html;
    if (footer === undefined) {
      const template = path.join(root, 'site-footer.fragment');
      if (!fs.lstatSync(template).isFile()) {
        throw new Error('Mẫu chân trang phải là tệp thông thường.');
      }
      footer = fs.readFileSync(template, 'utf8').trim();
    }
    const withCurrentPage = footer.replace(/class="footer-link" href="([^"]+)"/g, (link, href) =>
      href === page ? link.replace('class="footer-link"', 'class="footer-link footer-link--active" aria-current="page"') : link);
    return html.replace(marker, () => withCurrentPage);
  };
}

module.exports = { createSiteFooterRenderer };
