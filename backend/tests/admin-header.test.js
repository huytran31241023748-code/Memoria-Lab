// Kiểm tra chuyển panel ở nhiều chiều rộng vẫn giữ header và menu chung bằng JSDOM.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');

for (const width of [390, 768, 1366]) {
  test(`panel navigation preserves shared header and menu at ${width}px`, async t => {
    const dom = new JSDOM(readFileSync(resolve(__dirname, '../../admin.html'), 'utf8'), {
      url: 'http://localhost/admin.html#assets',
    });
    t.after(() => dom.window.close());
    dom.window.matchMedia = query => ({
      matches: query.includes("max-width") && width <= Number(query.match(/\d+/)[0]), addEventListener() {},
    });
    const doc = dom.window.document;
    doc.querySelector('[data-account-name]').textContent = 'Tên quản trị thử';
    const { mountAdminShell } = await import(pathToFileURL(resolve(__dirname, '../../js/admin/shell.js')));
    const { mountAdminOrders } = await import(pathToFileURL(resolve(__dirname, '../../js/admin/orders.js')));
    mountAdminShell(doc);
    const header = doc.querySelector('.admin-header');
    const original = header.outerHTML;
    const menu = doc.querySelector('#admin-menu-toggle');
    const originalMenu = [menu.hidden, menu.getAttribute('aria-expanded')];
    mountAdminOrders(doc);
    for (const panel of ['orders', 'assets', 'orders']) {
      dom.window.history.replaceState(null, '', `#${panel}`);
      dom.window.dispatchEvent(new dom.window.HashChangeEvent('hashchange'));
      await new Promise(setImmediate);
      assert.deepEqual([menu.hidden, menu.getAttribute('aria-expanded')], originalMenu);
      assert.equal(header.outerHTML, original);
      assert.equal(doc.querySelectorAll('.admin-header').length, 1);
    }
    const heading = doc.querySelector('#admin-orders-heading');
    assert.ok(heading.parentElement.querySelector('.ao-bell'), 'Order notifications share the title row');
    if (width < 768) {
      menu.click();
      assert.equal(doc.querySelector('#admin-sidebar').hidden, false);
      doc.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      assert.equal(doc.querySelector('#admin-sidebar').hidden, true);
    }
  });
}
