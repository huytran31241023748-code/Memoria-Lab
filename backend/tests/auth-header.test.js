const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '../..');
const user = { id: 1, email: 'a@example.test', display_name: '<img src=x onerror=alert(1)>', role: 'customer', phone: null };
const moduleUrl = pathToFileURL(path.join(root, 'js/account/header.js')).href;
const tick = async () => { for (let i = 0; i < 12; i++) await new Promise(resolve => setImmediate(resolve)); };
const guest = () => Response.json({ success: false, error: { code: 'AUTH_REQUIRED' } }, { status: 401 });
const current = value => Response.json({ success: true, data: value });

async function page(t, file = 'products.html', query = '') {
  const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), { url: `https://memoria.test/${file}${query}` });
  t.after(() => dom.window.close());
  const location = { href: dom.window.location.href, assign: value => { location.redirect = value; } };
  const { mountAccountHeader } = await import(moduleUrl);
  const mounted = mountAccountHeader(dom.window.document, location);
  await mounted.ready;
  return { dom, document: dom.window.document, entry: dom.window.document.querySelector('[data-account-entry]'), location, ...mounted };
}

test('header có phiên chỉ hiện icon dẫn account trước tìm kiếm/giỏ; không còn menu', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { calls.push({ url, options }); return current(user); });
  for (const file of ['index.html', 'products.html', 'product-detail.html', 'cart.html', 'about.html', 'contact.html', 'login.html', 'register.html', 'password-reset.html', 'account.html']) {
    const p = await page(t, file);
    assert.equal(p.entry.dataset.accountState, 'user');
    assert.equal(p.entry.hidden, false);
    assert.equal(p.entry.getAttribute('href'), 'account.html');
    assert.equal(p.document.querySelector('[data-account-guest]').hidden, true);
    assert.equal(p.document.querySelector('.account-menu'), null);
    assert.equal(p.entry.hasAttribute('aria-haspopup'), false);
    assert.equal(p.entry.parentElement.querySelector('img'), null);
    assert.equal(p.location.redirect, undefined);
    assert.equal(p.dom.window.localStorage.length, 0);
  }
  assert.ok(calls.every(call => call.url === '/api/auth/me' && call.options.credentials === 'same-origin' && call.options.cache === 'no-store'));
});

test('khách và phiên hết hạn hiện Đăng nhập/Đăng ký trước tìm kiếm/giỏ và giữ next', async t => {
  let active = true;
  t.mock.method(globalThis, 'fetch', async () => active ? current(user) : guest());
  const p = await page(t, 'cart.html');
  active = false;
  await p.refresh();
  assert.equal(p.entry.dataset.accountState, 'guest');
  assert.equal(p.entry.hidden, true);
  const guestLinks = p.document.querySelector('[data-account-guest]');
  assert.equal(guestLinks.hidden, false);
  assert.deepEqual([...guestLinks.querySelectorAll('a')].map(a=>a.getAttribute('href')), ['/login.html?next=%2Fcart.html','/register.html?next=%2Fcart.html']);
  assert.equal(p.location.redirect, undefined);
});

test('lỗi kiểm tra phiên giữ trạng thái error và không lộ lỗi server', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: { code: 'AUTH_STORAGE_UNAVAILABLE', message: 'SQL PRIVATE' } }, { status: 503 }));
  const p = await page(t);
  assert.equal(p.entry.dataset.accountState, 'error');
  assert.equal(p.location.redirect, undefined);
  assert.ok(!p.document.body.textContent.includes('SQL PRIVATE'));
  assert.equal(p.document.querySelector('.account-menu'), null);
});

test('logout gọi API và trả về trạng thái khách; lỗi logout giữ trạng thái phiên', async t => {
  let fail = true;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/auth/me') return current(user);
    assert.equal(url, '/api/auth/logout');
    assert.equal(options.method, 'POST');
    assert.equal(options.body, '{}');
    return fail ? Response.json({ error: { code: 'AUTH_STORAGE_UNAVAILABLE' } }, { status: 503 })
      : Response.json({ success: true, data: null });
  });
  const p = await page(t,'login.html');
  const button = p.document.querySelector('[data-account-logout]');
  button.click();
  await tick();
  assert.equal(p.entry.dataset.accountState, 'user');
  assert.equal(button.disabled, false);
  fail = false;
  button.click();
  await tick();
  assert.equal(p.entry.dataset.accountState, 'guest');
  assert.equal(p.entry.hidden, true);
  assert.equal(p.document.querySelector('[data-account-guest]').hidden, false);
});

test('mở lại login có phiên thì hiện đã đăng nhập; logout mới trả form', async t => {
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/me') ? current(user) : Response.json({ success: true, data: null }));
  const p = await page(t, 'login.html', '?next=%2Fcart.html');
  assert.equal(p.document.querySelector('form').hidden, true);
  assert.equal(p.document.querySelector('#auth-title').textContent, 'Bạn đã đăng nhập');
  assert.equal(p.document.querySelector('[data-auth-success] a').getAttribute('href'), '/cart.html');
  p.document.querySelector('[data-account-logout]').click();
  await tick();
  assert.equal(p.document.querySelector('form').hidden, false);
  assert.equal(p.document.querySelector('[data-auth-success]').hidden, true);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /đã đăng xuất/);
});

test('phiên được kiểm tra lại khi trang trở về từ bfcache; không giữ danh tính cũ', async t => {
  let active = true;
  t.mock.method(globalThis, 'fetch', async () => active ? current(user) : guest());
  const p = await page(t);
  active = false;
  p.dom.window.dispatchEvent(new p.dom.window.PageTransitionEvent('pageshow', { persisted: true }));
  await tick();
  assert.equal(p.entry.dataset.accountState, 'guest');
  assert.equal(p.entry.hidden, true);
});

test('kết quả /me cũ không ghi đè phiên mới sau sự kiện login', async t => {
  let resolveOld;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    if (calls === 1) return current(user);
    if (calls === 2) return new Promise(resolve => { resolveOld = resolve; });
    return current({ ...user, id: 2, email: 'b@example.test', display_name: 'B' });
  });
  const p = await page(t,'login.html');
  const old = p.refresh();
  p.document.dispatchEvent(new p.dom.window.CustomEvent('memoria:auth-changed'));
  await tick();
  resolveOld(guest());
  await old;
  assert.equal(p.entry.dataset.accountState, 'user');
  assert.match(p.document.querySelector('[data-auth-success] p').textContent, /b@example.test/);
});

test('login sau đăng ký vẫn giữ thông báo yêu cầu đăng nhập khi chưa có phiên', async t => {
  t.mock.method(globalThis, 'fetch', async () => guest());
  const p = await page(t, 'login.html', '?registered=1');
  assert.equal(p.document.querySelector('form').hidden, false);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /Đăng ký thành công/);
});

test('khung account yêu cầu khách login, chưa triển khai biểu mẫu hồ sơ', async t => {
  t.mock.method(globalThis, 'fetch', async () => guest());
  const p=await page(t,'account.html');
  assert.equal(p.location.redirect,'/login.html?next=%2Faccount.html');
  assert.equal(p.document.querySelector('[data-account-placeholder]').hidden,true);
  assert.equal(p.document.querySelector('form'),null);
});
