const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const express = require('express');
const { JSDOM } = require('jsdom');
const { createApp } = require('../src/app');

// Tách quyền quản trị khỏi các thao tác mua hàng dù cả hai đều có phiên hợp lệ.
test('phiên Admin bị chặn tại API khách nhưng giữ quyền hồ sơ và quản trị', async () => {
  const app = express();
  app.use((req, _res, next) => {
    req.user = { id: 3, role: 'admin', email: 'admin@example.test', display_name: 'Admin' };
    req.auth = { profile: req.user };
    next();
  });
  app.use(createApp({ serveFrontend: false }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const [method, url] of [
      ['GET', '/api/cart'], ['POST', '/api/cart/items'], ['POST', '/api/orders'],
      ['POST', '/api/payments/vnpay/create'], ['GET', '/api/designs/account'],
      ['POST', '/api/designs'], ['POST', '/api/uploads'], ['GET', '/api/auth/addresses'],
      ['GET', '/api/memories/editor/1'], ['POST', '/api/reviews/products/1'],
    ]) {
      const response = await fetch(base + url, { method });
      assert.equal(response.status, 403, `${method} ${url}`);
      assert.equal((await response.json()).error.code, 'FORBIDDEN');
    }
    assert.equal((await fetch(base + '/api/auth/me')).status, 200);
    assert.notEqual((await fetch(base + '/api/admin/dashboard')).status, 403);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

// Kiểm tra các lối điều hướng để quản trị viên luôn ở đúng khu vực quản trị.
test('Tài khoản Admin có hai mục, logo không dẫn ra cửa hàng và chỉ mở với phiên Admin', async t => {
  const root = resolve(__dirname, '../..');
  const { mountAdminAccount } = await import(pathToFileURL(resolve(root, 'js/pages/admin-account.js')).href);
  const html = readFileSync(resolve(root, 'admin-account.html'), 'utf8');
  let role = 'admin';
  let avatarUrl = null;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === '/admin.html') return new Response(`
      <link rel="stylesheet" href="./css/admin-next.css">
      <header class="admin-header wide-header">
        <div class="admin-header-title new-title">
          <a class="admin-brand" href="./index.html"><img src="./images/memoria-brand-mark.svg" alt="Memoria Lab"></a>
          <span class="admin-header-label">Điều hành</span>
        </div>
        <button class="btn btn--secondary admin-menu-toggle menu-next" type="button">Ẩn menu</button>
      </header>
    `, { headers: { 'Content-Type': 'text/html' } });
    if (url === '/api/auth/avatar') return Response.json({ success: true, data: { url: avatarUrl } });
    assert.equal(url, '/api/auth/me');
    return role ? Response.json({ success: true, data: { id: 3, role, display_name: 'Admin', email: 'admin@example.test' } })
      : Response.json({ success: false }, { status: 401 });
  });
  // Mở trang từ từng phần định danh trên URL để thử cả trường hợp truy cập trực tiếp.
  async function open(hash = '') {
    const dom = new JSDOM(html, { url: 'https://memoria.test/admin-account.html' + hash });
    t.after(() => dom.window.close());
    const location = { href: dom.window.location.href, assign: value => { location.redirect = value; } };
    await mountAdminAccount(dom.window.document, location);
    return { document: dom.window.document, location };
  }
  const admin = await open('#password');
  assert.deepEqual([...admin.document.querySelectorAll('.account-section-link')].map(link => link.hash), ['#profile', '#password']);
  assert.equal(admin.document.querySelector('.admin-brand').getAttribute('href'), null);
  assert.equal(admin.document.querySelector('.admin-brand img').getAttribute('src'), 'https://memoria.test/images/memoria-brand-mark.svg');
  assert.equal(admin.document.querySelector('.admin-header-label').textContent, 'Điều hành');
  assert.ok(admin.document.querySelector('header.wide-header .new-title'));
  assert.ok(admin.document.querySelector('link[href="https://memoria.test/css/admin-next.css"]'));
  const toggle = admin.document.querySelector('.admin-menu-toggle.menu-next');
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  toggle.click();
  assert.equal(admin.document.getElementById(toggle.getAttribute('aria-controls')).hidden, true);
  toggle.click();
  assert.equal(admin.document.getElementById(toggle.getAttribute('aria-controls')).hidden, false);
  assert.equal(admin.document.querySelector('[data-admin-content]').hidden, false);
  assert.equal(admin.document.querySelector('#password').hidden, false);
  assert.equal(admin.document.querySelector('#profile').hidden, true);
  assert.equal(admin.document.querySelector('[data-avatar-image]').hidden, true);
  assert.ok(admin.document.querySelector('[data-avatar-open]'));
  avatarUrl = 'https://images.example.test/admin-avatar.png';
  const withAvatar = await open();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(withAvatar.document.querySelector('[data-avatar-image]').src, avatarUrl);
  assert.equal(withAvatar.document.querySelector('.account-avatar svg').hasAttribute('hidden'), true);
  role = 'customer';
  const customer = await open();
  assert.equal(customer.location.redirect, '/account.html');
  assert.equal(customer.document.querySelector('[data-admin-content]').hidden, true);
  role = null;
  const guest = await open('#password');
  assert.equal(guest.location.redirect, '/login.html?next=%2Fadmin-account.html%23password');
});
