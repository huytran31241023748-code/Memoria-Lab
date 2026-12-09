const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '../..');
const moduleUrl = file => pathToFileURL(path.join(root, 'js/account', file)).href;

async function page(file, query = '') {
  const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), { url: `https://memoria.test/${file}${query}` });
  const { mountAuthPage } = await import(moduleUrl('auth-page.js'));
  const location = { href: dom.window.location.href, assign: value => { location.redirect = value; } };
  mountAuthPage(dom.window.document, location);
  return { dom, document: dom.window.document, form: dom.window.document.querySelector('form'), location };
}
function fill(p, data) {
  for (const [name, value] of Object.entries(data)) p.form.elements.namedItem(name).value = value;
}
async function submit(p) {
  p.form.dispatchEvent(new p.dom.window.Event('submit', { bubbles: true, cancelable: true }));
  for (let i = 0; i < 10; i++) await new Promise(resolve => setImmediate(resolve));
}
const registration = { display_name: 'Khách thử', email: ' Khach.A@Example.TEST ', phone: '', password: 'Aa12345!', confirm_password: 'Aa12345!' };

test('form đăng ký kiểm tra bốn nhóm mật khẩu, xác nhận và điện thoại trước gọi API', async t => {
  const p = await page('register.html');
  t.after(() => p.dom.window.close());
  const request = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Không được gọi API'); });
  fill(p, { ...registration, password: 'abcdefgh', confirm_password: 'khacnhau', phone: '123' });
  await submit(p);
  assert.equal(request.mock.callCount(), 0);
  for (const name of ['password', 'confirm_password', 'phone']) assert.equal(p.form.elements.namedItem(name).getAttribute('aria-invalid'), 'true');
  assert.equal(p.document.activeElement.name, 'phone');
  p.form.elements.phone.dispatchEvent(new p.dom.window.Event('input', { bubbles: true }));
  assert.equal(p.form.elements.phone.hasAttribute('aria-invalid'), false);
});

test('đăng ký gửi trường được phép, chuẩn hóa email, không cắt mật khẩu và trở lại đăng nhập giữ đích an toàn', async t => {
  const p = await page('register.html', '?next=%2Fcart.html');
  t.after(() => p.dom.window.close());
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, options };
    return Response.json({ success: true, data: { user: { id: 1 } } }, { status: 201 });
  });
  fill(p, { ...registration, password: ' Aa1234!', confirm_password: ' Aa1234!' });
  await submit(p);
  assert.equal(sent.url, '/api/auth/register');
  assert.equal(sent.options.credentials, 'same-origin');
  assert.deepEqual(JSON.parse(sent.options.body), { display_name: 'Khách thử', email: 'khach.a@example.test', phone: null, password: ' Aa1234!', confirm_password: ' Aa1234!' });
  assert.equal(p.location.redirect, '/login.html?registered=1&next=%2Fcart.html');
  assert.equal(p.form.elements.password.value, '');
  assert.equal(p.dom.window.localStorage.length, 0);
});

test('email trùng và SQL chưa sẵn sàng không báo đăng ký thành công hoặc lộ lỗi thô', async t => {
  const p = await page('register.html');
  t.after(() => p.dom.window.close());
  const response = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: { code: 'EMAIL_IN_USE', message: 'SQL private details' } }, { status: 409 }));
  fill(p, registration);
  await submit(p);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /đã được đăng ký/);
  assert.ok(!p.document.body.textContent.includes('SQL private details'));
  assert.equal(p.location.redirect, undefined);
  assert.equal(p.form.hidden, false);
  assert.equal(p.form.querySelector('[type="submit"]').disabled, false);
  response.mock.mockImplementation(async () => Response.json({ error: { code: 'AUTH_STORAGE_UNAVAILABLE' } }, { status: 503 }));
  await submit(p);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /Chưa thể xử lý/);
});

test('đăng nhập giữ mật khẩu gốc, hiển thị tên dưới dạng text và chỉ dẫn về đường nội bộ', async t => {
  const p = await page('login.html', '?next=https%3A%2F%2Fevil.test');
  t.after(() => p.dom.window.close());
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = JSON.parse(options.body);
    return Response.json({ success: true, data: { user: { id: 1, display_name: '<img src=x onerror=alert(1)>' } } });
  });
  fill(p, { email: 'USER@EXAMPLE.TEST', password: ' Original1! ' });
  await submit(p);
  assert.deepEqual(sent, { email: 'user@example.test', password: ' Original1! ' });
  const success = p.document.querySelector('[data-auth-success]');
  assert.equal(success.hidden, false);
  assert.equal(success.querySelector('img'), null);
  assert.match(success.textContent, /<img/);
  assert.equal(success.querySelector('a').getAttribute('href'), '/index.html');
  assert.equal(p.dom.window.localStorage.length, 0);
});

test('nút hiện mật khẩu, chống gửi lặp và phản hồi sai thông tin', async t => {
  const p = await page('login.html');
  t.after(() => p.dom.window.close());
  const toggle = p.form.querySelector('[data-toggle-password]');
  toggle.click();
  assert.equal(p.form.elements.password.type, 'text');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  toggle.click();
  assert.equal(p.form.elements.password.type, 'password');
  let resolve;
  const request = t.mock.method(globalThis, 'fetch', () => new Promise(done => { resolve = done; }));
  fill(p, { email: 'user@example.test', password: 'Incorrect1!' });
  await submit(p);
  await submit(p);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(p.form.getAttribute('aria-busy'), 'true');
  resolve(Response.json({ error: { code: 'INVALID_CREDENTIALS' } }, { status: 401 }));
  for (let i = 0; i < 10; i++) await new Promise(done => setImmediate(done));
  assert.equal(p.form.hasAttribute('aria-busy'), false);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /không đúng/);
});

test('quên mật khẩu gọi route hiện có, không giả gửi email khi dịch vụ chưa sẵn sàng', async t => {
  const p = await page('password-reset.html');
  t.after(() => p.dom.window.close());
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return Response.json({ error: { code: 'EMAIL_SERVICE_UNAVAILABLE' } }, { status: 503 });
  });
  fill(p, { email: 'USER@EXAMPLE.TEST' });
  await submit(p);
  assert.deepEqual(sent, { url: '/api/auth/password-reset', body: { email: 'user@example.test' } });
  assert.equal(p.document.querySelector('[data-auth-success]').hidden, true);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /Chưa thể gửi email/);
});

test('đặt lại mật khẩu có header/footer, loại token khỏi URL và gửi đúng route xác nhận', async t => {
  const p = await page('password-reset.html', '?token=FAKE_RESET_TOKEN');
  t.after(() => p.dom.window.close());
  let sent;
  const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return Response.json({ success: true, data: { passwordChanged: true, notification: 'pending' } });
  });
  assert.equal(p.dom.window.location.search, '?mode=new');
  assert.equal(p.document.querySelector('#auth-title').textContent, 'Đặt lại mật khẩu');
  assert.equal(p.form.querySelector('[data-reset-complete]').hidden, false);
  assert.equal(p.form.querySelector('[data-reset-request]').hidden, true);
  assert.ok(p.document.querySelector('header'));
  assert.ok(p.document.querySelector('footer'));
  fill(p, { password: 'Aa12345!', confirm_password: 'Aa12345!' });
  await submit(p);
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(sent, { url: '/api/auth/password-reset/complete', body: { token: 'FAKE_RESET_TOKEN', password: 'Aa12345!', confirm_password: 'Aa12345!' } });
  assert.equal(p.document.querySelector('[data-auth-success]').hidden, false);
  assert.match(p.document.querySelector('[data-auth-success]').textContent, /Mật khẩu đã được cập nhật/);
  assert.match(p.document.querySelector('[data-auth-success]').textContent, /đang chờ gửi lại/);
});

test('đích tiếp tục từ chối URL ngoài, credentials, đường chưa có và vòng lặp trang auth', async () => {
  const { safeReturnPath } = await import(moduleUrl('navigation.js'));
  const base = 'https://memoria.test/login.html';
  for (const input of ['https://evil.test/cart.html', '//evil.test', '/login.html', '/future-page.html', '/api/auth/me', 'https://a:b@memoria.test/cart.html', '\\evil.test', '/cart.html\n']) {
    assert.equal(safeReturnPath(input, base), null, input);
  }
  assert.equal(safeReturnPath('/product-detail.html?id=2#options', base), '/product-detail.html?id=2#options');
  assert.equal(safeReturnPath('/account.html', base), '/account.html');
});

test('login hiển thị riêng thiếu trường, email sai định dạng và mật khẩu sai định dạng trước API', async t => {
  const p = await page('login.html');
  t.after(() => p.dom.window.close());
  const request = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Không gọi API khi định dạng sai'); });
  await submit(p);
  assert.match(p.document.querySelector('#email-error').textContent, /Vui lòng nhập email/);
  assert.match(p.document.querySelector('#password-error').textContent, /Vui lòng nhập mật khẩu/);
  fill(p, { email: 'invalid', password: 'abcdefgh' });
  await submit(p);
  assert.match(p.document.querySelector('#email-error').textContent, /định dạng/);
  assert.match(p.document.querySelector('#password-error').textContent, /không đúng định dạng/);
  assert.equal(request.mock.callCount(), 0);
});

test('màn hình đặt lại ở chế độ xem mẫu không có token không gửi yêu cầu đổi mật khẩu', async t => {
  const p = await page('password-reset.html', '?mode=new');
  t.after(() => p.dom.window.close());
  const request = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Không có token'); });
  fill(p, { password: 'NewPass2!', confirm_password: 'NewPass2!' });
  await submit(p);
  assert.equal(request.mock.callCount(), 0);
  assert.match(p.document.querySelector('[data-form-status]').textContent, /mở liên kết/);
});

test('quên mật khẩu dùng phản hồi chung, không khẳng định đã gửi email hoặc tài khoản tồn tại', async t => {
  const p = await page('password-reset.html');
  t.after(() => p.dom.window.close());
  t.mock.method(globalThis, 'fetch', async () => Response.json({ success: true, data: { requested: true } }, { status: 202 }));
  fill(p, { email: 'user@example.test' });
  await submit(p);
  assert.equal(p.document.querySelector('[data-auth-success]').hidden, false);
  assert.match(p.document.querySelector('[data-auth-success]').textContent, /Nếu email đã được đăng ký/);
  assert.ok(!p.document.querySelector('[data-auth-success]').textContent.includes('đã gửi'));
});
