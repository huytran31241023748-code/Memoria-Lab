// Chạy riêng trên DB local có baseline đầy đủ. HTTP tới Brevo được giả lập.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const db = require('../src/config/database');
const { emailConfig } = require('../src/config/email');
const { hashSessionToken } = require('../src/utils/auth/session-token');
const notices = require('../src/models/auth/email-notification.model');
const { drainNotifications } = require('../src/services/auth/email-dispatch.service');
const { deliverRecoveryNotification } = require('../src/services/auth/recovery-email.service');

test('reset qua SQL thật và adapter Brevo, lỗi gửi giữ sự kiện để thử lại', async t => {
  assert.equal(process.env.SQL_SERVER, '127.0.0.1');
  assert.equal(process.env.SQL_DATABASE, 'MemoriaLab_AddressTest');
  assert.equal(process.env.AUTH_NOTIFICATION_DATABASE_CONFIRM, 'MemoriaLab_AddressTest');
  process.env.NODE_ENV = 'test';
  const origin = process.env.APP_BASE_URL;
  assert.equal(origin, 'http://localhost:3001');
  Object.assign(emailConfig, {
    apiKey: 'fake-test-key', senderEmail: 'sender@example.test', senderName: 'Memoria Lab',
  });
  const pool = await db.getPool();
  const target = (await pool.request().query("SELECT DB_NAME() AS db, CAST(SERVERPROPERTY('EngineEdition') AS INT) AS edition")).recordset[0];
  assert.equal(target.db, 'MemoriaLab_AddressTest');
  assert.notEqual(target.edition, 5);
  const queued = (await pool.request().query("SELECT COUNT(*) AS total FROM dbo.email_outbox WHERE event_key LIKE 'auth:%' AND status <> 'sent'")).recordset[0].total;
  assert.equal(queued, 0, 'DB thử phải sạch hàng đợi auth trước lượt thử.');
  const server = require('../src/app').createApp({ serveFrontend: false }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const rawFetch = globalThis.fetch;
  const email = 'recovery-' + randomUUID() + '@example.test';
  const password = 'Original!3Aa';
  let failure = false;
  const messages = [];
  const provider = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url !== 'https://api.brevo.com/v3/smtp/email') return rawFetch(url, options);
    assert.equal(options.headers['api-key'], 'fake-test-key');
    const message = JSON.parse(options.body);
    assert.equal(message.to[0].email, email);
    if (failure) return Response.json({ message: 'fake error' }, { status: 503 });
    messages.push(message);
    return Response.json({ messageId: '<fake-test@example.test>' }, { status: 201 });
  });
  const send = (route, body, cookie) => rawFetch(base + '/api/auth/' + route, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  const login = value => send('login', { email, password: value });
  const tokenFrom = message => new URL(message.textContent.match(/http:\/\/\S+/)[0]).searchParams.get('token');
  const complete = token => send('password-reset/complete', {
    token, password: 'Changed!4Aa', confirm_password: 'Changed!4Aa',
  });
  try {
    assert.equal((await send('register', { email, password, display_name: 'Recovery Test' })).status, 201);
    const signed = await login(password);
    assert.equal(signed.status, 200);
    const cookie = signed.headers.get('set-cookie').split(';')[0];
    for (const address of ['unknown-' + email, email]) {
      const response = await send('password-reset', { email: address });
      assert.equal(response.status, 202);
      assert.deepEqual((await response.json()).data, { requested: true });
    }
    failure = true;
    await drainNotifications();
    const [eventKey] = await notices.listPendingNotifications();
    assert.ok(eventKey);
    const failed = (await pool.request().input('key', db.sql.VarChar(128), eventKey)
      .query('SELECT status,attempts FROM dbo.email_outbox WHERE event_key=@key')).recordset[0];
    assert.equal(failed.status, 'failed');
    failure = false;
    // Hai worker cùng sự kiện: khóa SQL chỉ cho một lượt gửi.
    const deliveries = await Promise.all([
      deliverRecoveryNotification(eventKey), deliverRecoveryNotification(eventKey),
    ]);
    assert.equal(deliveries.filter(Boolean).length, 1);
    assert.equal(messages.length, 1);
    assert.deepEqual(await notices.listPendingNotifications(), []);
    const token = tokenFrom(messages[0]);
    const stored = (await pool.request().input('hash', db.sql.Binary(32), hashSessionToken(token))
      .query('SELECT token_hash, DATEDIFF(MINUTE,created_at,expires_at) AS minutes FROM dbo.password_reset_requests WHERE token_hash=@hash')).recordset[0];
    assert.ok(stored);
    assert.equal(stored.minutes, 30);

    // Mô phỏng worker dừng sau khi claim, lần sau khôi phục cùng sự kiện.
    await send('password-reset', { email });
    const [interruptedKey] = await notices.listPendingNotifications();
    await pool.request().input('key', db.sql.VarChar(128), interruptedKey)
      .query("UPDATE dbo.email_outbox SET status='sending' WHERE event_key=@key");
    await drainNotifications();
    const latestToken = tokenFrom(messages.at(-1));
    assert.equal((await complete(token)).status, 400);
    const latestHash = hashSessionToken(latestToken);
    await pool.request().input('hash', db.sql.Binary(32), latestHash)
      .query('UPDATE dbo.password_reset_requests SET created_at=DATEADD(MINUTE,-31,SYSUTCDATETIME()),expires_at=DATEADD(MINUTE,-1,SYSUTCDATETIME()) WHERE token_hash=@hash');
    assert.equal((await complete(latestToken)).status, 400);
    await send('password-reset', { email });
    await drainNotifications();
    const finalToken = tokenFrom(messages.at(-1));
    const completed = await Promise.all([complete(finalToken), complete(finalToken)]);
    assert.deepEqual(completed.map(response => response.status).sort(), [200, 400]);
    const success = completed.find(response => response.status === 200);
    assert.equal((await success.json()).data.passwordChanged, true);
    failure = true;
    await drainNotifications();
    assert.equal((await rawFetch(base + '/api/auth/me', { headers: { Cookie: cookie } })).status, 401);
    assert.equal((await login(password)).status, 401);
    assert.equal((await login('Changed!4Aa')).status, 200);
    failure = false;
    await drainNotifications();
    const notice = messages.at(-1);
    assert.ok(!notice.textContent.includes('Changed!4Aa'));
    assert.ok(!notice.textContent.includes(finalToken));
    assert.deepEqual(await notices.listPendingNotifications(), []);
  } finally {
    provider.mock.restore();
    await new Promise(resolve => server.close(resolve));
    await pool.request().input('email', db.sql.VarChar(254), email).query(`
      DECLARE @id INT = (SELECT user_id FROM dbo.users WHERE email=@email);
      DELETE FROM dbo.email_outbox WHERE user_id=@id;
      DELETE FROM dbo.password_reset_requests WHERE user_id=@id;
      DELETE FROM dbo.auth_sessions WHERE user_id=@id;
      DELETE FROM dbo.users WHERE user_id=@id;
    `);
    await db.closePool();
  }
});
