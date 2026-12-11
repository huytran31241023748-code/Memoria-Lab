// Chạy riêng bằng npm run test:auth-sql; không nằm trong npm test giả lập.
// Chỉ dùng DB local chuyên kiểm thử xác thực 18h. Không gọi email hoặc truy cập Azure.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const database = require('../src/config/database');
const { createApp } = require('../src/app');
const { seedAuth } = require('../scripts/seed-auth');
const { verifyPassword } = require('../src/utils/auth/password');
const { hashSessionToken } = require('../src/utils/auth/session-token');
const { loginAttemptKey } = require('../src/utils/auth/login-key');

const origin = 'http://localhost:3000';
const tag = randomBytes(6).toString('hex');
const emails = { registered: `sql-${tag}@example.test`, race: `race-${tag}@example.test`, missing: `missing-${tag}@example.test` };
const fixtures = [
  { email: 'khach.a@example.test', role: 'customer', password: process.env.AUTH_SEED_CUSTOMER_A_PASSWORD },
  { email: 'khach.b@example.test', role: 'customer', password: process.env.AUTH_SEED_CUSTOMER_B_PASSWORD },
  { email: 'admin.qa@example.test', role: 'admin', password: process.env.AUTH_SEED_ADMIN_PASSWORD }
];
let pool, server, base, ready = false;

before(async () => {
  if (process.env.NODE_ENV !== 'development' || process.env.SQL_SERVER !== '127.0.0.1'
    || process.env.SQL_DATABASE !== 'MemoriaLab_AuthTest'
    || process.env.AUTH_SQL_TEST_DATABASE_CONFIRM !== 'MemoriaLab_AuthTest') {
    throw new Error('Chỉ chạy trên 127.0.0.1/MemoriaLab_AuthTest có xác nhận riêng.');
  }
  if (process.env.APP_BASE_URL !== origin || fixtures.some(row => !row.password)) {
    throw new Error('Cần origin localhost và mật khẩu seed riêng; không in chúng ra log.');
  }
  pool = await database.getPool();
  const target = (await pool.request().query(`SELECT DB_NAME() AS db,
    CAST(SERVERPROPERTY('EngineEdition') AS INT) AS edition,
    CONVERT(VARCHAR(48),CONNECTIONPROPERTY('local_net_address')) AS address;`)).recordset[0];
  assert.equal(target.db, 'MemoriaLab_AuthTest');
  assert.notEqual(target.edition, 5, 'Không chạy integration ghi dữ liệu trên Azure SQL.');
  assert.equal(target.address, '127.0.0.1');
  for (const fixture of fixtures) {
    const row = (await pool.request().input('email', database.sql.VarChar(254), fixture.email)
      .query('SELECT user_id,role,status,password_hash FROM dbo.users WHERE email=@email;')).recordset[0];
    assert.ok(row, 'Cần chạy seed trước integration.');
    assert.equal(row.role, fixture.role);
    assert.equal(row.status, 'active');
    assert.ok(await verifyPassword(fixture.password, row.password_hash), 'Mật khẩu seed không khớp cấu hình riêng.');
    fixture.id = row.user_id;
  }
  ready = true;
  await clearAttempts();
  server = createApp({ serveFrontend: false }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

async function clearAttempts() {
  for (const email of [...fixtures.map(row => row.email), ...Object.values(emails)]) {
    await pool.request().input('key', database.sql.Char(64), loginAttemptKey(email))
      .query('DELETE FROM dbo.login_attempts WHERE attempt_key=@key;');
  }
}

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  try {
    if (ready) {
      // Chỉ dọn dữ liệu của lượt thử này trong DB local đã được xác nhận.
      for (const email of [emails.registered, emails.race]) {
        await pool.request().input('email', database.sql.VarChar(254), email).query(`
          DELETE s FROM dbo.auth_sessions AS s JOIN dbo.users AS u ON u.user_id=s.user_id WHERE u.email=@email;
          DELETE FROM dbo.users WHERE email=@email;`);
      }
      await clearAttempts();
      for (const fixture of fixtures) {
        await pool.request().input('id', database.sql.Int, fixture.id).query(`
          UPDATE dbo.users SET status='active' WHERE user_id=@id;
          UPDATE dbo.auth_sessions SET revoked_at=SYSUTCDATETIME() WHERE user_id=@id AND revoked_at IS NULL;`);
      }
    }
  } finally {
    await database.closePool();
  }
});

function post(route, body, cookie, requestOrigin = origin) {
  return fetch(base + '/api/auth/' + route, { method: 'POST', headers: {
    'Content-Type': 'application/json', ...(requestOrigin ? { Origin: requestOrigin } : {}),
    ...(cookie ? { Cookie: cookie } : {})
  }, body: JSON.stringify(body) });
}
const cookieOf = response => response.headers.get('set-cookie')?.split(';')[0];
const tokenHashOf = cookie => hashSessionToken(cookie.slice(cookie.indexOf('=') + 1));
const login = (fixture, password = fixture.password, cookie) => post('login', { email: fixture.email, password }, cookie);
const me = cookie => fetch(base + '/api/auth/me', { headers: cookie ? { Cookie: cookie } : {} });
async function sessionRow(cookie) {
  return (await pool.request().input('hash', database.sql.Binary(32), tokenHashOf(cookie))
    .query('SELECT user_id,created_at,expires_at,absolute_expires_at,revoked_at FROM dbo.auth_sessions WHERE session_token_hash=@hash;')).recordset[0];
}
async function alterSession(cookie, sql) {
  await pool.request().input('hash', database.sql.Binary(32), tokenHashOf(cookie)).query(sql);
}

test('SQL-01: 21 cột schema auth và hồ sơ tồn tại; app chỉ đọc ghi, không có quyền tạo bảng', async () => {
  const row = (await pool.request().query(`SELECT
    (SELECT COUNT(*) FROM sys.columns WHERE object_id IN (OBJECT_ID('dbo.users'),OBJECT_ID('dbo.login_attempts'),OBJECT_ID('dbo.auth_sessions'))) AS columns,
    HAS_PERMS_BY_NAME(DB_NAME(),'DATABASE','CREATE TABLE') AS ddl,
    HAS_PERMS_BY_NAME('dbo','SCHEMA','ALTER') AS alter_schema;`)).recordset[0];
  assert.equal(row.columns, 21);
  assert.equal(row.ddl, 0);
  assert.equal(row.alter_schema, 0);
});

test('SQL-02: hai Customer và Admin login qua mssql, danh tính /me từ DB, không lộ hash/token', async () => {
  for (const fixture of fixtures) {
    const response = await login(fixture);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.user.id, fixture.id);
    assert.equal(body.data.user.role, fixture.role);
    assert.doesNotMatch(JSON.stringify(body), /password|hash|session_token/);
    assert.match(response.headers.get('set-cookie'), /HttpOnly/);
    assert.match(response.headers.get('set-cookie'), /SameSite=Lax/);
    const cookie = cookieOf(response);
    assert.equal((await sessionRow(cookie)).user_id, fixture.id);
    const current = await me(cookie);
    assert.equal(current.status, 200);
    assert.equal((await current.json()).data.id, fixture.id);
  }
});

test('SQL-03: chưa login 401; Customer vào Admin 403; Admin qua middleware tới service còn khung 501', async () => {
  const url = base + '/api/admin/dashboard';
  assert.equal((await fetch(url)).status, 401);
  const customer = cookieOf(await login(fixtures[0]));
  assert.equal((await fetch(url, { headers: { Cookie: customer } })).status, 403);
  const admin = cookieOf(await login(fixtures[2]));
  assert.equal((await fetch(url, { headers: { Cookie: admin } })).status, 501);
});

test('SQL-04: đăng ký lưu SQL/hash và email chuẩn hóa, chưa tạo phiên', async () => {
  const response = await post('register', { email: ` ${emails.registered.toUpperCase()} `,
    password: fixtures[0].password, display_name: ' Khách SQL thử ' });
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('set-cookie'), null);
  const row = (await pool.request().input('email', database.sql.VarChar(254), emails.registered)
    .query('SELECT user_id,email,password_hash,role,status,display_name,created_at,updated_at FROM dbo.users WHERE email=@email;')).recordset[0];
  assert.ok(row);
  assert.equal(row.role, 'customer');
  assert.equal(row.status, 'active');
  assert.equal(row.display_name, 'Khách SQL thử');
  assert.ok(row.created_at instanceof Date && row.updated_at instanceof Date);
  assert.ok(await verifyPassword(fixtures[0].password, row.password_hash));
  assert.ok(row.password_hash !== fixtures[0].password);
  const logged = await login({ email: emails.registered, password: fixtures[0].password });
  assert.equal(logged.status, 200);
});

test('hồ sơ SQL lưu ngày sinh và giới tính tùy chọn, kiểm tra dữ liệu và xóa được', async () => {
  const signedIn = await login({ email: emails.registered, password: fixtures[0].password });
  assert.equal(signedIn.status, 200);
  const cookie = cookieOf(signedIn);
  const patchProfile = fields => fetch(base + '/api/auth/me', {
    method: 'PATCH',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  const readProfile = async () => {
    const response = await me(cookie);
    assert.equal(response.status, 200);
    return (await response.json()).data;
  };
  const initial = await readProfile();
  assert.equal(initial.birth_date, null);
  assert.equal(initial.gender, null);

  for (const fields of [{ birth_date: '2001-02-29' }, { birth_date: '9999-01-01' }, { gender: 'unknown' }]) {
    assert.equal((await patchProfile(fields)).status, 400);
  }
  const saved = await patchProfile({ birth_date: '2000-02-29', gender: 'female' });
  assert.equal(saved.status, 200);
  assert.deepEqual((await saved.json()).data, { ...initial, birth_date: '2000-02-29', gender: 'female' });
  const stored = await readProfile();
  assert.equal(stored.birth_date, '2000-02-29');
  assert.equal(stored.gender, 'female');

  assert.equal((await patchProfile({ birth_date: null })).status, 200);
  assert.equal((await readProfile()).gender, 'female');
  assert.equal((await patchProfile({ gender: null })).status, 200);
  assert.deepEqual(await readProfile(), initial);
});

test('SQL-05: email trùng chuẩn hóa 409; hai đăng ký đồng thời chỉ tạo một dòng SQL', async () => {
  const body = { email: emails.registered.toUpperCase(), password: fixtures[0].password, display_name: 'Trùng' };
  assert.equal((await post('register', body)).status, 409);
  const results = await Promise.all([post('register', { ...body, email: emails.race }), post('register', { ...body, email: emails.race })]);
  assert.deepEqual(results.map(response => response.status).sort(), [201, 409]);
  const row = (await pool.request().input('email', database.sql.VarChar(254), emails.race)
    .query('SELECT COUNT(*) AS total FROM dbo.users WHERE email=@email;')).recordset[0];
  assert.equal(row.total, 1);
});

test('SQL-06: thiếu/sai định dạng và role tự khai bị từ chối; Origin không hợp lệ bị chặn', async () => {
  for (const body of [{}, { email: 'bad', password: fixtures[0].password },
    { email: fixtures[0].email, password: 'weak' }]) {
    assert.equal((await post('login', body)).status, 400);
  }
  assert.equal((await post('register', { email: emails.missing, password: fixtures[0].password,
    display_name: 'Tự khai', role: 'admin' })).status, 400);
  for (const source of ['https://outside.example.test', null]) {
    assert.equal((await post('login', { email: fixtures[0].email, password: fixtures[0].password }, null, source)).status, 403);
  }
});

test('SQL-07: email chưa có và mật khẩu sai đều 401 với thông báo chung', async () => {
  for (const fixture of [fixtures[0], { email: emails.missing, password: fixtures[0].password }]) {
    const response = await login(fixture, 'Incorrect1!');
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.message, 'Email hoặc mật khẩu không đúng.');
  }
});

test('SQL-08: login lại thu hồi cookie cũ; logout thu hồi SQL và cookie không dùng lại được', async () => {
  const first = cookieOf(await login(fixtures[0]));
  const response = await login(fixtures[0], fixtures[0].password, first);
  assert.equal(response.status, 200);
  const second = cookieOf(response);
  assert.ok(first !== second);
  assert.ok((await sessionRow(first)).revoked_at instanceof Date);
  assert.equal((await me(first)).status, 401);
  const logout = await post('logout', {}, second);
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie'), /^memoria_session_dev=;/);
  assert.match(logout.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970 00:00:00 GMT/);
  assert.ok((await sessionRow(second)).revoked_at instanceof Date);
  assert.equal((await me(second)).status, 401);
});

test('SQL-09: danh tính A không đổi khi client tự khai ID B hoặc role Admin', async () => {
  const cookie = cookieOf(await login(fixtures[0]));
  const response = await fetch(base + `/api/auth/me?user_id=${fixtures[1].id}&role=admin`, {
    headers: { Cookie: cookie, 'X-User-Id': String(fixtures[1].id), 'X-Role': 'admin' }
  });
  assert.equal(response.status, 200);
  const user = (await response.json()).data;
  assert.equal(user.id, fixtures[0].id);
  assert.equal(user.role, 'customer');
  assert.ok(user.id !== fixtures[1].id);
});

test('SQL-10: khóa tài khoản trong SQL chặn cả login và phiên đã cấp', async () => {
  const cookie = cookieOf(await login(fixtures[0]));
  try {
    await pool.request().input('id', database.sql.Int, fixtures[0].id)
      .query("UPDATE dbo.users SET status='locked' WHERE user_id=@id;");
    assert.equal((await me(cookie)).status, 401);
    assert.equal((await login(fixtures[0])).status, 401);
  } finally {
    await pool.request().input('id', database.sql.Int, fixtures[0].id)
      .query("UPDATE dbo.users SET status='active' WHERE user_id=@id;");
  }
});

test('SQL-11: phiên hết hạn idle và absolute bị từ chối theo thời gian SQL', async () => {
  const idle = cookieOf(await login(fixtures[0]));
  await alterSession(idle, `UPDATE dbo.auth_sessions SET created_at=DATEADD(MINUTE,-31,SYSUTCDATETIME()),
    expires_at=DATEADD(SECOND,-1,SYSUTCDATETIME()),absolute_expires_at=DATEADD(HOUR,12,SYSUTCDATETIME()) WHERE session_token_hash=@hash;`);
  assert.equal((await me(idle)).status, 401);
  const absolute = cookieOf(await login(fixtures[0]));
  await alterSession(absolute, `UPDATE dbo.auth_sessions SET created_at=DATEADD(HOUR,-25,SYSUTCDATETIME()),
    expires_at=DATEADD(HOUR,-2,SYSUTCDATETIME()),absolute_expires_at=DATEADD(HOUR,-1,SYSUTCDATETIME()) WHERE session_token_hash=@hash;`);
  assert.equal((await me(absolute)).status, 401);
});

test('SQL-12: gia hạn không vượt absolute; không làm sống lại phiên bị thu hồi', async () => {
  const cookie = cookieOf(await login(fixtures[0]));
  await alterSession(cookie, `UPDATE dbo.auth_sessions SET expires_at=DATEADD(MINUTE,1,SYSUTCDATETIME()),
    absolute_expires_at=DATEADD(MINUTE,2,SYSUTCDATETIME()) WHERE session_token_hash=@hash;`);
  assert.equal((await me(cookie)).status, 200);
  const row = await sessionRow(cookie);
  assert.equal(row.expires_at.getTime(), row.absolute_expires_at.getTime());
  await alterSession(cookie, 'UPDATE dbo.auth_sessions SET revoked_at=SYSUTCDATETIME() WHERE session_token_hash=@hash;');
  assert.equal((await me(cookie)).status, 401);
});

test('SQL-13: mật khẩu đúng đăng nhập ngay sau sáu lượt sai và bỏ qua bản ghi chặn cũ', async () => {
  await clearAttempts();
  const fixture = fixtures[1];
  const key = loginAttemptKey(fixture.email);
  await pool.request().input('key', database.sql.Char(64), key).query(`
    INSERT INTO dbo.login_attempts (attempt_key, failure_count, window_started_at, blocked_until)
    VALUES (@key, 5, SYSUTCDATETIME(), DATEADD(MINUTE, 15, SYSUTCDATETIME()));`);
  for (let i = 0; i < 6; i++) {
    const response = await login(fixture, 'Incorrect1!');
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('retry-after'), null);
  }
  assert.equal((await login(fixture)).status, 200);
});

test('SQL-15: seed chạy lặp phải rollback, giữ nguyên ba tài khoản và mật khẩu/role', async () => {
  await assert.rejects(seedAuth(), error => error.number === 51053);
  for (const fixture of fixtures) {
    const row = (await pool.request().input('id', database.sql.Int, fixture.id)
      .query('SELECT role,password_hash FROM dbo.users WHERE user_id=@id;')).recordset[0];
    assert.equal(row.role, fixture.role);
    assert.ok(await verifyPassword(fixture.password, row.password_hash));
  }
});

test('đổi mật khẩu xác minh mật khẩu cũ và thu hồi mọi phiên chính chủ', async () => {
  const account = { email: emails.race, password: fixtures[0].password };
  const first = cookieOf(await login(account));
  const second = cookieOf(await login(account));
  const other = cookieOf(await login(fixtures[1]));
  const changedPassword = 'NextPass!4Aa';
  const command = {
    current_password: account.password, password: changedPassword, confirm_password: changedPassword,
  };
  assert.equal((await post('password-change', command)).status, 401);
  assert.equal((await post('password-change', command, first, 'https://outside.invalid')).status, 403);
  assert.equal((await post('password-change', { ...command, current_password: 'Wrong!1Aa' }, first)).status, 400);
  assert.equal((await post('password-change', { ...command, confirm_password: 'Mismatch!2Aa' }, first)).status, 400);
  assert.equal((await me(first)).status, 200);
  const results = await Promise.all([
    post('password-change', command, first),
    post('password-change', command, second),
  ]);
  assert.equal(results.filter(result => result.status === 200).length, 1);
  assert.ok(results.every(result => [200, 401, 409].includes(result.status)));
  const success = results.find(result => result.status === 200);
  assert.match(success.headers.get('set-cookie'), /^memoria_session_dev=;/);
  assert.match(success.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
  assert.equal((await me(first)).status, 401);
  assert.equal((await me(second)).status, 401);
  assert.equal((await me(other)).status, 200);
  assert.equal((await login(account)).status, 401);
  assert.equal((await login(account, changedPassword)).status, 200);
});
