const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const accounts = require('../src/models/auth/account.model');
const attempts = require('../src/models/auth/login-attempt.model');
const store = require('../src/models/auth/session.model');
const { hashPassword, verifyPassword } = require('../src/utils/auth/password');
const { AppError } = require('../src/utils/app-error');
const { createApp } = require('../src/app');

// Adapter dữ liệu giả để thử HTTP/service; không giả đây là kiểm thử T-SQL/Azure.
const users = new Map();
const rows = new Map();
const counters = new Map();
const queues = new Map();
const oldEnv = {};
const origin = 'http://localhost:3000';
const password = 'SeedPass1!';
let clock = Date.now();
let server, base, nextId = 30;
let findSpy;
const times = () => ({ created_at: new Date(clock), expires_at: new Date(clock + 1800000),
  absolute_expires_at: new Date(clock + 86400000), revoked_at: null, checked_at: new Date(clock) });

before(async () => {
  for (const name of ['NODE_ENV', 'APP_BASE_URL', 'SESSION_SECRET']) oldEnv[name] = process.env[name];
  process.env.NODE_ENV = 'test';
  process.env.APP_BASE_URL = origin;
  process.env.SESSION_SECRET = 'test-fixture-secret-not-a-real-credential-123';
  const hash = await hashPassword(password);
  for (const [user_id, email, role] of [[25, 'a@example.test', 'customer'], [26, 'b@example.test', 'customer'], [27, 'admin@example.test', 'admin']]) {
    users.set(email, { user_id, email, password_hash: hash, role, status: 'active', display_name: 'Tài khoản thử', phone: null });
  }
  findSpy = mock.method(accounts, 'findAccountByEmail', async ({ email }) => users.get(email) || null);
  mock.method(accounts, 'insertAccount', async data => {
    if (users.has(data.email)) throw new AppError(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
    const row = { ...data, user_id: nextId++, role: 'customer', status: 'active' };
    users.set(row.email, row);
    return row;
  });
  mock.method(store, 'createSession', async ({ tokenHash, userId, passwordHash }) => {
    const account = [...users.values()].find(user => user.user_id === userId);
    if (!account || account.status !== 'active' || account.password_hash !== passwordHash) return null;
    const row = { ...times(), user_id: userId };
    rows.set(tokenHash.toString('hex'), row);
    return row;
  });
  mock.method(store, 'resolveAndRenewSession', async hashValue => {
    const row = rows.get(hashValue.toString('hex'));
    const account = [...users.values()].find(user => user.user_id === row?.user_id);
    if (!row || !account || row.revoked_at || account.status !== 'active'
      || row.expires_at <= clock || row.absolute_expires_at <= clock) return null;
    row.expires_at = new Date(Math.min(clock + 1800000, row.absolute_expires_at.getTime()));
    return { ...row, ...account, checked_at: new Date(clock) };
  });
  mock.method(store, 'revokeSession', async hashValue => {
    const row = rows.get(hashValue.toString('hex'));
    if (!row || row.revoked_at) return false;
    row.revoked_at = new Date(clock);
    return true;
  });
  mock.method(attempts, 'withAttempt', async (key, operation) => {
    const previous = queues.get(key) || Promise.resolve();
    let release;
    const current = new Promise(resolve => { release = resolve; });
    const tail = previous.then(() => current);
    queues.set(key, tail);
    await previous;
    try {
      if (!counters.has(key)) counters.set(key, { failure_count: 0, window_started_at: new Date(clock), blocked_until: null });
      return await operation({ transaction: {}, attempt: { ...counters.get(key), checked_at: new Date(clock) } });
    } finally {
      release();
      if (queues.get(key) === tail) queues.delete(key);
    }
  });
  mock.method(attempts, 'recordFailure', async key => {
    const value = counters.get(key);
    if ((value.blocked_until && value.blocked_until <= clock) || value.window_started_at.getTime() + 900000 <= clock) {
      value.failure_count = 0;
      value.window_started_at = new Date(clock);
      value.blocked_until = null;
    }
    value.failure_count += 1;
    if (value.failure_count >= 5) value.blocked_until = new Date(clock + 900000);
    return { ...value, checked_at: new Date(clock) };
  });
  mock.method(attempts, 'clearFailures', async key => { counters.delete(key); });
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  mock.restoreAll();
  for (const name of Object.keys(oldEnv)) {
    if (oldEnv[name] === undefined) delete process.env[name];
    else process.env[name] = oldEnv[name];
  }
});

function post(path, body, extra = {}) {
  return fetch(base + '/api/auth/' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, ...extra }, body: JSON.stringify(body) });
}
const login = (email, value = password, extra) => post('login', { email, password: value }, extra);
const cookieOf = response => response.headers.get('set-cookie')?.split(';')[0];
const me = cookie => fetch(base + '/api/auth/me', { headers: { Cookie: cookie } });

test('bản 18h giữ reset ở khung 501 và chưa công bố route/trang khôi phục task sau', async () => {
  const beforeFind = findSpy.mock.callCount();
  const reset = await post('password-reset', { email: 'a@example.test' });
  assert.equal(reset.status, 501);
  assert.equal((await reset.json()).error.code, 'NOT_IMPLEMENTED');
  assert.equal((await post('password-reset/complete', { token: 'unused' })).status, 404);
  assert.equal((await fetch(base + '/password-reset.html')).status, 404);
  assert.equal(findSpy.mock.callCount(), beforeFind);
});

test('đăng ký 201 chỉ tạo Customer, băm mật khẩu và chưa cấp phiên', async () => {
  const response = await post('register', { email: ' New@Example.TEST ', password: 'Abcd123!', display_name: ' Khách mới ' });
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('set-cookie'), null);
  const data = await response.json();
  assert.equal(data.data.user.role, 'customer');
  assert.equal(data.data.user.email, 'new@example.test');
  assert.equal(data.data.user.display_name, 'Khách mới');
  assert.doesNotMatch(JSON.stringify(data), /password|hash|session_token/);
  assert.equal(await verifyPassword('Abcd123!', users.get('new@example.test').password_hash), true);
  assert.equal((await fetch(base + '/api/auth/me')).status, 401);
  assert.equal((await post('register', { email: 'NEW@example.test', password: 'Abcd123!', display_name: 'A' })).status, 409);
});

test('hai đăng ký đồng thời cùng email chỉ tạo một tài khoản', async () => {
  const body = { email: 'race@example.test', password: 'Abcd123!', display_name: 'Khách thử' };
  const results = await Promise.all([post('register', body), post('register', body)]);
  assert.deepEqual(results.map(response => response.status).sort(), [201, 409]);
});

test('mật khẩu sai chính sách và tự khai role/status bị chặn trước lưu dữ liệu', async () => {
  const body = { email: 'bad@example.test', password: 'Abcd123!', display_name: 'Khách thử' };
  for (const changes of [{ password: 'abcd123!' }, { password: 'Aa1!bbb' }, { password: 'Aa1!' + 'b'.repeat(13) }, { role: 'admin' }, { status: 'active' }]) {
    const response = await post('register', { ...body, ...changes });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  assert.equal(users.has('bad@example.test'), false);
});

test('nguồn đăng ký/login giả mạo không đọc tài khoản hoặc cấp phiên', async () => {
  const beforeFind = findSpy.mock.callCount();
  for (const path of ['register', 'login']) {
    const response = await post(path, { email: 'a@example.test', password }, { Origin: 'https://attacker.example.test' });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('set-cookie'), null);
  }
  assert.equal(findSpy.mock.callCount(), beforeFind);
});

test('hai Customer và Admin login được, quyền lấy từ SQL và không lộ token qua JSON', async () => {
  for (const [email, id, role] of [['a@example.test', 25, 'customer'], ['b@example.test', 26, 'customer'], ['admin@example.test', 27, 'admin']]) {
    const response = await login(email);
    assert.equal(response.status, 200);
    const cookie = cookieOf(response);
    assert.match(response.headers.get('set-cookie'), /HttpOnly/);
    assert.match(response.headers.get('set-cookie'), /SameSite=Lax/);
    const payload = await response.json();
    assert.equal(payload.data.user.id, id);
    assert.equal(payload.data.user.role, role);
    assert.doesNotMatch(JSON.stringify(payload), /password|hash|token/);
    assert.equal((await (await me(cookie)).json()).data.id, id);
    const admin = await fetch(base + '/api/admin/dashboard', { headers: { Cookie: cookie, 'x-role': 'admin' } });
    assert.equal(admin.status, role === 'admin' ? 501 : 403);
  }
});

test('login lại thay mã phiên, thu hồi phiên hiện tại; logout xóa cookie và vô hiệu hóa bản sao', async () => {
  const first = await login('a@example.test');
  const oldCookie = cookieOf(first);
  const second = await login('a@example.test', password, { Cookie: oldCookie });
  const cookie = cookieOf(second);
  assert.notEqual(cookie, oldCookie);
  assert.equal((await me(oldCookie)).status, 401);
  const wrongOrigin = await post('logout', {}, { Cookie: cookie, Origin: 'null' });
  assert.equal(wrongOrigin.status, 403);
  assert.equal((await me(cookie)).status, 200);
  const logout = await post('logout', {}, { Cookie: cookie });
  assert.equal(logout.status, 200);
  assert.equal((await me(cookie)).status, 401);
});

test('sai thông tin/locked/email không tồn tại cùng lỗi; thành công xóa đếm thử sai', async () => {
  const account = users.get('b@example.test');
  account.status = 'locked';
  const locked = await login(account.email);
  account.status = 'active';
  const wrong = await login(account.email, 'Wrong123!');
  const missing = await login('missing@example.test', 'Wrong123!');
  for (const response of [locked, wrong, missing]) {
    assert.equal(response.status, 401);
    const error = (await response.json()).error;
    assert.equal(error.code, 'INVALID_CREDENTIALS');
    assert.equal(error.message, 'Email hoặc mật khẩu không đúng.');
  }
  assert.equal((await login(account.email)).status, 200);
  for (let i = 0; i < 4; i++) assert.equal((await login(account.email, 'Wrong123!')).status, 401);
  assert.equal((await login(account.email)).status, 200);
});

test('login từ chối mật khẩu sai định dạng trước khi đối chiếu tài khoản SQL', async () => {
  const beforeFind = findSpy.mock.callCount();
  for (const password of ['', 'abcdefgh', 'ABCDEFGH', '12345678', 'Abcd1234', 'Aa1!' + 'b'.repeat(13)]) {
    assert.equal((await login('a@example.test', password)).status, 400);
  }
  assert.equal(findSpy.mock.callCount(), beforeFind);
});

test('các lượt sai đồng thời bị đếm chung; chặn 15 phút không tự gia hạn; hết chặn được đăng nhập', async () => {
  const responses = await Promise.all(Array.from({ length: 6 }, () => login('throttle@example.test', 'Wrong123!')));
  assert.deepEqual(responses.map(response => response.status).sort(), [401, 401, 401, 401, 429, 429]);
  const blocked = await login('throttle@example.test', password);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('retry-after'), '900');
  clock += 1000;
  const again = await login('throttle@example.test', password);
  assert.equal(again.headers.get('retry-after'), '899');
  // Thêm tài khoản thử tương ứng sau khi đã chặn định danh không tồn tại.
  users.set('throttle@example.test', { ...users.get('a@example.test'), user_id: 90, email: 'throttle@example.test' });
  clock += 899000;
  assert.equal((await login('throttle@example.test')).status, 200);
});

test('cửa sổ thử sai hết hạn thì mở lượt đếm mới', async () => {
  for (let i = 0; i < 4; i++) assert.equal((await login('window@example.test', 'Wrong123!')).status, 401);
  clock += 900000;
  assert.equal((await login('window@example.test', 'Wrong123!')).status, 401);
});

test('phiên hết idle tại 30 phút và absolute tại 24 giờ bị chặn', async () => {
  let response = await login('a@example.test');
  let cookie = cookieOf(response);
  clock += 1800000;
  assert.equal((await me(cookie)).status, 401);
  response = await login('a@example.test');
  cookie = cookieOf(response);
  for (let i = 0; i < 47; i++) {
    clock += 1799999;
    assert.equal((await me(cookie)).status, 200);
  }
  const active = [...rows.values()].filter(row => row.user_id === 25 && !row.revoked_at).at(-1);
  clock = active.absolute_expires_at.getTime();
  assert.equal((await me(cookie)).status, 401);
});

test('thiếu cấu hình secret từ chối login an toàn, không gọi storage xác thực', async () => {
  const saved = process.env.SESSION_SECRET;
  delete process.env.SESSION_SECRET;
  const beforeFind = findSpy.mock.callCount();
  try {
    const response = await login('a@example.test');
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, 'AUTH_CONFIG_REQUIRED');
    assert.equal(findSpy.mock.callCount(), beforeFind);
  } finally { process.env.SESSION_SECRET = saved; }
});
