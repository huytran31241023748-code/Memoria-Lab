const { test, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createSessionToken, hashSessionToken } = require('../src/utils/auth/session-token');
const { createSessionManager } = require('../src/services/auth/session-manager');
const sessions = require('../src/services/auth/session-manager');
const { readSessionCookieConfig, readSessionCookie, setSessionCookie, clearSessionCookie } = require('../src/utils/auth/session-cookie');
const { createApp } = require('../src/app');
const database = require('../src/config/database');
const sessionStore = require('../src/models/auth/session.model');
const adminMetrics = require('../src/models/admin/metrics.model');

afterEach(() => mock.restoreAll());
const NOW = Date.UTC(2026, 11, 8, 8);
const idle = 30 * 60 * 1000;
const absolute = 24 * 60 * 60 * 1000;
const account = { user_id: 25, email: 'khach.a@example.test', role: 'customer', status: 'active', display_name: 'Khách A', phone: null };
const record = (overrides = {}) => ({ ...account, created_at: new Date(NOW), expires_at: new Date(NOW + idle), absolute_expires_at: new Date(NOW + absolute), revoked_at: null, ...overrides });

// Kiểm tra dữ liệu lưu trữ chỉ chứa giá trị băm của mã phiên.
test('chỉ lưu hash khi cấp phiên cho tài khoản đã xác thực, không nhận tài khoản locked', async () => {
  let saved;
  const manager = createSessionManager({ now: () => NOW, store: {
    async createSession(data) { saved = data; return record(); },
    async revokeSession() {},
  } });
  const issued = await manager.issueForVerifiedAccount({ ...account, password_hash: 'private-test-hash' });
  assert.deepEqual(saved.tokenHash, hashSessionToken(issued.token));
  assert.equal(saved.userId, 25);
  assert.equal(saved.token, undefined);
  assert.equal(issued.user, undefined);
  await assert.rejects(manager.issueForVerifiedAccount({ ...account, status: 'locked', password_hash: 'private-test-hash' }), error => error.status === 401);
});

// Đối chiếu thời gian hết hạn, trạng thái thu hồi và quyền hoạt động của tài khoản.
test('từ chối phiên hết hạn, thu hồi, tài khoản khóa và vai trò không hợp lệ', async () => {
  const token = createSessionToken();
  const cases = [null, record({ expires_at: new Date(NOW) }), record({ absolute_expires_at: new Date(NOW) }),
    record({ revoked_at: new Date(NOW) }), record({ status: 'locked' }), record({ role: 'owner' }),
    record({ user_id: '25' }), record({ created_at: null }), record({ absolute_expires_at: new Date(NOW + absolute + 1) })];
  for (const row of cases) {
    const manager = createSessionManager({ now: () => NOW, store: { async resolveAndRenewSession() { return row; } } });
    assert.equal(await manager.resolve(token), null);
  }
});

test('phiên gần hạn tuyệt đối chỉ được gia hạn tới hạn tối đa 24 giờ', async () => {
  const token = createSessionToken();
  const nearEnd = NOW + absolute - 1;
  const manager = createSessionManager({ now: () => nearEnd, store: {
    async resolveAndRenewSession(hash) {
      assert.deepEqual(hash, hashSessionToken(token));
      return record({ expires_at: new Date(NOW + absolute) });
    },
  } });
  const auth = await manager.resolve(token);
  assert.deepEqual(auth.user, { id: 25, role: 'customer' });
  assert.equal(auth.session.expiresAt.getTime(), NOW + absolute);
});

// Loại mã sai cấu trúc trước khi truy vấn kho phiên.
test('token giả không truy vấn storage; thu hồi chỉ truyền hash', async () => {
  const token = createSessionToken();
  let calls = 0;
  const manager = createSessionManager({ store: {
    async resolveAndRenewSession() { calls += 1; },
    async revokeSession(hash) { assert.deepEqual(hash, hashSessionToken(token)); calls += 1; return true; },
  } });
  assert.equal(await manager.resolve('25;role=admin'), null);
  assert.equal(await manager.revoke('bad'), false);
  assert.equal(calls, 0);
  assert.equal(await manager.revoke(token), true);
  assert.equal(calls, 1);
});

// Kiểm tra thông báo lỗi để tránh lộ cấu hình kết nối.
test('lỗi storage không đưa chuỗi kết nối, SQL hoặc token ra ngoài', async () => {
  mock.method(database, 'getPool', async () => { throw new Error('password=private; SELECT secret'); });
  await assert.rejects(sessionStore.resolveAndRenewSession(hashSessionToken(createSessionToken())), error => {
    assert.equal(error.status, 503);
    assert.equal(error.code, 'AUTH_STORAGE_UNAVAILABLE');
    assert.doesNotMatch(error.message, /password|private|SELECT secret/);
    return true;
  });
});

// So sánh thuộc tính cookie giữa môi trường HTTPS và máy phát triển.
test('cookie HTTPS có bảo vệ, localhost chỉ có ngoại lệ trong development/test', () => {
  const secure = readSessionCookieConfig({ NODE_ENV: 'production', APP_BASE_URL: 'https://memoria.example.test' });
  assert.equal(secure.name, '__Host-memoria_session');
  assert.deepEqual(secure.options, { httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
  assert.equal(readSessionCookieConfig({ NODE_ENV: 'development', APP_BASE_URL: 'http://localhost:3000' }).name, 'memoria_session_dev');
  for (const env of [
    {}, { NODE_ENV: 'production', APP_BASE_URL: 'http://localhost:3000' },
    { NODE_ENV: 'development', APP_BASE_URL: 'http://public.example.test' },
    { APP_BASE_URL: 'https://user:secret@example.test' }, { APP_BASE_URL: 'https://example.test/path' },
  ]) assert.throws(() => readSessionCookieConfig(env), error => error.code === 'AUTH_CONFIG_REQUIRED');
});

test('cookie trùng tên hoặc sai định dạng bị từ chối; đặt/xóa cùng thuộc tính', () => {
  const config = readSessionCookieConfig({ APP_BASE_URL: 'https://memoria.example.test' });
  const token = createSessionToken();
  const header = `${config.name}=${token}`;
  assert.equal(readSessionCookie({ headers: { cookie: header } }, config), token);
  assert.equal(readSessionCookie({ headers: { cookie: `${header}; ${header}` } }, config), null);
  assert.equal(readSessionCookie({ headers: { cookie: `${config.name}=bad` } }, config), null);
  let set, cleared;
  const res = { cookie(...args) { set = args; }, clearCookie(...args) { cleared = args; } };
  setSessionCookie(res, config, { token, absoluteExpiresAt: new Date(NOW + absolute) }, NOW);
  clearSessionCookie(res, config);
  assert.equal(set[2].maxAge, absolute);
  assert.equal(set[2].domain, undefined);
  assert.deepEqual(cleared, [config.name, config.options]);
});

// Gửi yêu cầu HTTP để kiểm tra nhận diện tài khoản và phân quyền theo phiên.
test('HTTP đọc danh tính từ phiên, chặn Customer gọi Admin và không lộ hash/token', async () => {
  const oldBase = process.env.APP_BASE_URL;
  process.env.APP_BASE_URL = 'https://memoria.example.test';
  const tokenA = createSessionToken();
  const tokenB = createSessionToken();
  const tokenAdmin = createSessionToken();
  const rows = new Map([
    [hashSessionToken(tokenA).toString('hex'), record({account_created_at:'2026-12-10'})],
    [hashSessionToken(tokenB).toString('hex'), record({ user_id: 26, email: 'khach.b@example.test' })],
    [hashSessionToken(tokenAdmin).toString('hex'), record({ user_id: 27, role: 'admin' })],
  ]);
  const manager = createSessionManager({ now: () => NOW, store: {
    async resolveAndRenewSession(hash) { return rows.get(hash.toString('hex')) || null; },
  } });
  const resolveMock = mock.method(sessions, 'resolve', manager.resolve);
  mock.method(adminMetrics, 'readDashboardMetrics', async () => ({
    summary: {
      gross_revenue_vnd: '0',
      successful_payment_orders: '0',
      total_orders: '0',
      new_customers: '0',
      sold_products_quantity: '0',
      unpaid_orders: '0',
    },
    daily: [],
    bestSellers: [],
    waitingSummary: { total_quantity: '0' },
    waitingProducts: [],
    orderStatuses: [],
    actionItems: [
      { action_key: 'failedPrintFiles', available: 1, item_count: '0' },
      { action_key: 'paidOrdersMissingReadyFiles', available: 1, item_count: '0' },
      { action_key: 'paymentsNeedingReconciliation', available: 1, item_count: '0' },
      { action_key: 'newContactRequests', available: 0, item_count: null },
    ],
  }));
  mock.method(sessionStore, 'revokeSession', async hash => {
    const row = rows.get(hash.toString('hex'));
    if (row) row.revoked_at = new Date(NOW);
    return Boolean(row);
  });
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const headers = token => ({ cookie: `__Host-memoria_session=${token}`, 'x-role': 'admin', 'x-user-id': '27' });
  try {
    assert.equal((await fetch(base + '/api/auth/me?userId=27', { headers: { 'x-role': 'admin' } })).status, 401);
    for (const [token, id] of [[tokenA, 25], [tokenB, 26], [tokenAdmin, 27]]) {
      const response = await fetch(base + '/api/auth/me?userId=99', { headers: headers(token) });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const data = await response.json();
      assert.equal(data.data.id, id);
      assert.doesNotMatch(JSON.stringify(data), /password_hash|tokenHash|session_token|private-test/);
      assert.equal(data.data.birth_date, null);
      assert.equal(data.data.gender, null);
      assert.equal(data.data.created_at, token === tokenA ? '2026-12-10' : null);
      assert.equal(Object.keys(data.data).length, 8);
    }
    assert.equal((await fetch(base + '/api/admin/dashboard', { headers: headers(tokenA) })).status, 403);
    assert.equal((await fetch(base + '/api/admin/dashboard?from=2026-12-10&to=2026-12-10', { headers: headers(tokenAdmin) })).status, 200);
    const resolvesBeforeCsrf = resolveMock.mock.callCount();
    for (const source of [undefined, 'null', 'https://memoria.example.test.attacker.test']) {
      const bad = { ...headers(tokenB) };
      if (source !== undefined) bad.origin = source;
      const response = await fetch(base + '/api/auth/logout', { method: 'POST', headers: bad });
      assert.equal(response.status, 403);
      assert.equal(rows.get(hashSessionToken(tokenB).toString('hex')).revoked_at, null);
    }
    assert.equal(resolveMock.mock.callCount(), resolvesBeforeCsrf);
    const logout = await fetch(base + '/api/auth/logout', {
      method: 'POST', headers: { ...headers(tokenB), origin: 'https://memoria.example.test' },
    });
    assert.equal(logout.status, 200);
    assert.deepEqual(await logout.json(), { success: true, data: null });
    assert.match(logout.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
    assert.equal((await fetch(base + '/api/auth/me', { headers: headers(tokenB) })).status, 401);
    rows.get(hashSessionToken(tokenA).toString('hex')).status = 'locked';
    const locked = await fetch(base + '/api/auth/me', { headers: headers(tokenA) });
    assert.equal(locked.status, 401);
    assert.match(locked.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (oldBase === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = oldBase;
  }
});
