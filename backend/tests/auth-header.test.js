const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '../..');
const user = { id: 1, email: 'a@example.test', display_name: '<img src=x onerror=alert(1)>', role: 'customer', phone: null, created_at: '2026-12-10' };
const moduleUrl = pathToFileURL(path.join(root, 'js/account/header.js')).href;
const tick = async () => { for (let i = 0; i < 12; i++) await new Promise(resolve => setImmediate(resolve)); };
const guest = () => Response.json({ success: false, error: { code: 'AUTH_REQUIRED' } }, { status: 401 });
const current = value => Response.json({ success: true, data: value });

// Dựng trang với phiên giả lập để thử cùng thanh điều hướng trên nhiều màn hình.
async function page(t, file = 'products.html', query = '') {
  const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), { url: `https://memoria.test/${file}${query}` });
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new dom.window.Event('close')); };
  t.after(() => dom.window.close());
  const location = { href: dom.window.location.href, assign: value => { location.redirect = value; } };
  if (file === 'account.html') {
    const profileUrl = pathToFileURL(path.join(root, 'js/account/profile.js')).href;
    const { mountAccountProfile, mountPasswordChange } = await import(profileUrl);
    mountAccountProfile(dom.window.document);
    mountPasswordChange(dom.window.document, location);
  }
  const { mountAccountHeader } = await import(moduleUrl);
  const mounted = mountAccountHeader(dom.window.document, location);
  await mounted.ready;
  return { dom, document: dom.window.document, entry: dom.window.document.querySelector('[data-account-entry]'), location, ...mounted };
}

// Mô phỏng lựa chọn của khách trong hộp xác nhận đăng xuất.
function answerLogout(document, answer) {
  const dialog = document.querySelector('dialog[open]');
  assert.match(dialog.textContent, /Bạn muốn đăng xuất\?/);
  const button = [...dialog.querySelectorAll('button')].find(item => item.textContent === answer);
  assert.ok(button);
  button.click();
}

// Đối chiếu tên, ảnh và các mục điều hướng của khách đã đăng nhập.
test('header có phiên hiện avatar và tên an toàn, giữ đường vào tài khoản', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return current(url === '/api/auth/avatar' ? { url: 'https://images.example.test/avatar.png' } : user);
  });
  for (const file of ['index.html', 'products.html', 'product-detail.html', 'cart.html', 'about.html', 'contact.html', 'login.html', 'register.html', 'account.html']) {
    const p = await page(t, file);
    assert.equal(p.entry.dataset.accountState, 'user');
    assert.equal(p.entry.hidden, false);
    assert.equal(p.entry.getAttribute('href'), 'account.html');
    assert.equal(p.document.querySelector('[data-account-guest]').hidden, true);
    assert.equal(p.document.querySelector('.account-menu').hidden, true);
    assert.equal(p.entry.getAttribute('aria-expanded'), 'false');
    await tick();
    assert.equal(p.entry.querySelector('.account-entry-name').textContent, user.display_name);
    assert.equal(p.entry.querySelector('img').src, 'https://images.example.test/avatar.png');
    assert.equal(p.entry.querySelector('svg').hasAttribute('hidden'), true);
    assert.equal(p.location.redirect, undefined);
    assert.equal(p.dom.window.localStorage.length, 0);
  }
  assert.ok(calls.every(call => ['/api/auth/me', '/api/auth/avatar'].includes(call.url)
    && call.options.credentials === 'same-origin' && call.options.cache === 'no-store'));
});

test('menu khách hàng có danh sách yêu thích và đóng khi chọn, nhấn Escape hoặc bấm bên ngoài', async t => {
  t.mock.method(globalThis, 'fetch', async url => current(url.endsWith('/avatar') ? { url: null } : user));
  const p = await page(t, 'account.html');
  const menu = p.document.querySelector('.account-menu');
  assert.deepEqual([...menu.querySelectorAll('a')].map(a => a.getAttribute('href')), [
    '/account.html#profile', '/account.html#addresses', '/account.html#orders', '/account.html#wishlist', '/account.html#designs', '/account.html#password',
  ]);
  p.entry.click();
  assert.equal(menu.hidden, false);
  assert.equal(p.entry.getAttribute('aria-expanded'), 'true');
  const designs = menu.querySelector('a[href$="#designs"]');
  designs.focus();
  designs.dispatchEvent(new p.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(menu.hidden, true);
  assert.equal(p.document.activeElement, p.entry);
  p.entry.dispatchEvent(new p.dom.window.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  assert.equal(menu.hidden, false);
  designs.click();
  assert.equal(menu.hidden, true);
  p.entry.click();
  p.document.body.click();
  assert.equal(menu.hidden, true);
});

// Kiểm tra khả năng thử lại khi máy chủ chưa xác nhận đăng xuất.
test('đăng xuất từ menu hiện lỗi khi thất bại và trả header về khách khi thành công', async t => {
  let canLogOut = false;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/auth/me') return current(user);
    if (url === '/api/auth/avatar') return current({ url: null });
    assert.equal(url, '/api/auth/logout');
    assert.equal(options.method, 'POST');
    calls++;
    return canLogOut ? current(null) : Response.json({ success: false }, { status: 503 });
  });
  const p = await page(t);
  const menu = p.document.querySelector('.account-menu');
  const logout = menu.querySelector('button[data-account-logout]');
  assert.equal(logout.textContent, 'Đăng xuất');
  p.entry.click();
  logout.click();
  answerLogout(p.document, 'Không');
  await tick();
  assert.equal(calls, 0);
  assert.equal(p.entry.dataset.accountState, 'user');
  logout.click();
  answerLogout(p.document, 'Có');
  await tick();
  assert.equal(menu.hidden, false);
  assert.ok(menu.querySelector('[role="status"]').textContent);
  assert.equal(p.entry.hidden, false);
  canLogOut = true;
  logout.click();
  answerLogout(p.document, 'Có');
  await tick();
  assert.equal(calls, 2);
  assert.equal(menu.hidden, true);
  assert.equal(p.entry.hidden, true);
  assert.equal(p.document.querySelector('[data-account-guest]').hidden, false);
});

// Thử các lối vào tài khoản khi phiên hiện tại thuộc quản trị viên.
test('header Admin hiện link hồ sơ Admin, tên hồ sơ và phát profile cho avatar', async t => {
  const admin = { ...user, role: 'admin' };
  t.mock.method(globalThis, 'fetch', async () => current(admin));
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'admin.html'), 'utf8'), {
    url: 'https://memoria.test/admin.html',
  });
  t.after(() => dom.window.close());
  const profiles = [];
  dom.window.document.addEventListener('memoria:account-profile', event => profiles.push(event.detail));
  const { mountAccountHeader } = await import(moduleUrl);
  const mounted = mountAccountHeader(dom.window.document);
  await mounted.ready;
  const entry = dom.window.document.querySelector('[data-account-entry]');

  assert.equal(entry.hidden, false);
  assert.equal(entry.getAttribute('href'), 'admin-account.html');
  assert.equal(entry.querySelector('[data-account-name]').textContent, admin.display_name);
  assert.equal(entry.querySelector('[data-account-role]').textContent, 'Admin');
  assert.equal(entry.querySelector('[data-account-role]').hidden, false);
  assert.equal(entry.getAttribute('aria-label'), `Tài khoản: ${admin.display_name}`);
  assert.equal(dom.window.document.querySelector('[data-account-guest]').hidden, true);
  assert.deepEqual(profiles, [admin]);
  assert.equal(entry.querySelector('[data-account-name] img'), null);
});

test('phiên Admin đưa icon tài khoản và nút tiếp tục đến khung quản trị', async t => {
  t.mock.method(globalThis, 'fetch', async () => current({ ...user, role: 'admin' }));
  const p = await page(t, 'login.html');
  assert.equal(p.entry.getAttribute('href'), 'admin.html');
  assert.equal(p.entry.getAttribute('aria-label'), 'Quản trị');
  assert.equal(p.entry.hasAttribute('aria-expanded'), false);
  assert.equal(p.document.querySelector('.account-menu').hidden, true);
  assert.equal(p.document.querySelector('[data-auth-success] a').getAttribute('href'), '/admin.html');
  assert.equal(p.document.querySelector('[data-account-guest]').hidden, true);
});

test('phiên Admin không mở hồ sơ khách khi quay lại từ URL tài khoản', async t => {
  t.mock.method(globalThis, 'fetch', async () => current({ ...user, role: 'admin' }));
  const account = await page(t, 'account.html', '#designs');
  assert.equal(account.location.redirect, '/admin.html');
  assert.equal(account.document.querySelector('[data-account-placeholder]').hidden, true);

  const login = await page(t, 'login.html', '?next=%2Faccount.html%23addresses');
  assert.equal(login.location.redirect, '/admin.html');
});

// Tách trường hợp hết phiên khỏi lỗi kiểm tra phiên do máy chủ.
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
  assert.equal(p.document.querySelector('.account-menu').hidden, true);
});

// Đối chiếu trạng thái thanh điều hướng sau khi máy chủ thu hồi phiên.
test('logout gọi API và trả về trạng thái khách; lỗi logout giữ trạng thái phiên', async t => {
  let fail = true;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/auth/me') return current(user);
    if (url === '/api/auth/avatar') return current({ url: null });
    assert.equal(url, '/api/auth/logout');
    assert.equal(options.method, 'POST');
    assert.equal(options.body, '{}');
    return fail ? Response.json({ error: { code: 'AUTH_STORAGE_UNAVAILABLE' } }, { status: 503 })
      : Response.json({ success: true, data: null });
  });
  const p = await page(t,'login.html');
  const button = p.document.querySelector('[data-account-logout]');
  button.click();
  answerLogout(p.document, 'Có');
  await tick();
  assert.equal(p.entry.dataset.accountState, 'user');
  assert.equal(button.disabled, false);
  fail = false;
  button.click();
  answerLogout(p.document, 'Có');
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
  answerLogout(p.document, 'Có');
  await tick();
  assert.equal(p.document.querySelector('form').hidden, false);
  assert.equal(p.document.querySelector('[data-auth-success]').hidden, true);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /đã đăng xuất/);
});

// Mô phỏng mở lại trang và nhận phản hồi cũ sau khi phiên đã thay đổi.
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
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === '/api/auth/avatar') return current({ url: null });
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

// Kiểm tra truy cập trực tiếp trang hồ sơ khi chưa đăng nhập.
test('trang account yêu cầu khách login và ẩn biểu mẫu hồ sơ', async t => {
  t.mock.method(globalThis, 'fetch', async () => guest());
  const p=await page(t,'account.html');
  assert.equal(p.location.redirect,'/login.html?next=%2Faccount.html');
  assert.equal(p.document.querySelector('[data-account-placeholder]').hidden,true);
  assert.equal(p.document.querySelector('[data-profile-form]').hidden, true);
});

// Theo dõi việc điền hồ sơ và cập nhật dữ liệu của chính tài khoản đang mở.
test('hồ sơ hiển thị thông tin từ phiên và cập nhật giao diện sau khi lưu', async t => {
  let patch;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/auth/me');
    if (options.method !== 'PATCH') return current(user);
    patch = JSON.parse(options.body);
    return current({ ...user, ...patch });
  });
  const { document, dom } = await page(t, 'account.html');
  assert.equal(document.querySelector('[data-profile-name]').textContent, user.display_name);
  assert.equal(document.querySelector('[data-profile-name] img'), null);
  assert.equal(document.querySelector('[data-profile-birth-date]').textContent, '');
  assert.equal(document.querySelector('[data-profile-gender]').textContent, '');
  assert.equal(document.querySelector('[data-profile-created-at]').textContent, '10/12/2026');
  document.querySelector('[data-profile-edit]').click();
  const form = document.querySelector('[data-profile-form]');
  assert.equal(form.hidden, false);
  form.elements.namedItem('display_name').value = 'Tên mới';
  form.elements.namedItem('phone').value = '0912345678';
  form.elements.namedItem('birth_date').value = '2000-02-29';
  form.elements.namedItem('gender').value = 'female';
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  await tick();
  assert.deepEqual(patch, { display_name: 'Tên mới', phone: '0912345678', birth_date: '2000-02-29', gender: 'female' });
  assert.equal(form.hidden, true);
  assert.equal(document.querySelector('[data-profile-name]').textContent, 'Tên mới');
  assert.equal(document.querySelector('[data-profile-created-at]').textContent, '10/12/2026');
  assert.equal(document.querySelector('[data-profile-birth-date]').textContent, '29/02/2000');
  assert.equal(document.querySelector('[data-profile-gender]').textContent, 'Nữ');
  assert.equal(document.querySelector('[data-profile-status]').textContent, 'Đã lưu thông tin tài khoản.');
});

for (const file of ['account.html', 'admin-account.html']) {
  // Thử rời từng ô để kiểm tra lỗi trước khi gửi biểu mẫu đổi mật khẩu.
  test(file + ' báo lỗi khi rời ô và đối chiếu xác nhận ngay khi nhập', async t => {
    const { window } = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'));
    t.after(() => window.close());
    const { document } = window;
    const { mountPasswordChange } = await import('../../js/account/profile.js');
    mountPasswordChange(document);
    const form = document.querySelector('[data-password-change-form]');
    const [current, password, confirm] = form.querySelectorAll('input[type=password]');
    const type = (field, value) => {
      field.value = value;
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    };
    current.dispatchEvent(new window.Event('blur'));
    assert.equal(current.getAttribute('aria-invalid'), 'true');
    type(current, 'abc');
    current.dispatchEvent(new window.Event('blur'));
    assert.match(current.nextElementSibling.textContent, /định dạng/);
    type(current, 'Original!2Aa');
    assert.ok(!current.hasAttribute('aria-invalid'));
    type(password, 'abc');
    password.dispatchEvent(new window.Event('blur'));
    assert.match(password.nextElementSibling.textContent, /8–16/);
    type(password, 'NextPass!3Aa');
    assert.equal(password.nextElementSibling.hidden, true);
    type(confirm, 'Next');
    assert.match(confirm.nextElementSibling.textContent, /chưa khớp/);
    type(confirm, password.value);
    assert.equal(confirm.nextElementSibling.hidden, true);
    type(password, 'NewPass!4Aa');
    assert.equal(confirm.getAttribute('aria-invalid'), 'true');
    window.dispatchEvent(new window.Event('hashchange'));
    assert.equal(form.querySelector('[aria-invalid]'), null);
    assert.equal(confirm.nextElementSibling.hidden, true);
  });
}

test('đổi mật khẩu kiểm tra xác nhận trước API và chuyển về login sau thành công', async t => {
  let command;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/auth/me') return current(user);
    assert.equal(url, '/api/auth/password-change');
    command = JSON.parse(options.body);
    return current({ passwordChanged: true });
  });
  const { document, dom, location } = await page(t, 'account.html');
  const form = document.querySelector('[data-password-change-form]');
  form.elements.namedItem('current_password').value = 'Original!2Aa';
  form.elements.namedItem('password').value = 'NextPass!3Aa';
  form.elements.namedItem('confirm_password').value = 'Mismatch!3Aa';
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  assert.equal(command, undefined);
  form.elements.namedItem('confirm_password').value = 'NextPass!3Aa';
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  await tick();
  assert.equal(command.current_password, 'Original!2Aa');
  assert.equal(location.redirect, '/login.html?password_changed=1');
  assert.equal(form.elements.namedItem('current_password').value, '');
});
