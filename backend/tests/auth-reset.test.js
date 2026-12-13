const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const tokens = require('../src/models/auth/reset-token.model');
const notices = require('../src/models/auth/email-notification.model');
const email = require('../src/services/email.service');
const recoveryMail = require('../src/services/auth/recovery-email.service');
const { retryNotifications } = require('../scripts/retry-auth-notifications');
const { hashPassword, verifyPassword } = require('../src/utils/auth/password');
const { createSessionToken, hashSessionToken } = require('../src/utils/auth/session-token');
const { AppError } = require('../src/utils/app-error');
const { createApp } = require('../src/app');
const rows = new Map();
const pending = new Map();
const messages = [];
const clock = Date.UTC(2026, 11, 9);
const origin = 'http://localhost:3000';
const oldEnv = {};
let account, other, base, server, oldHash, providerFailure = false, rejectRecipient = false, receiptOverride;
let enqueueSpy, insertSpy;
let revokedUsers;
const invalidLink = () => new AppError(400, 'RESET_LINK_INVALID', 'Liên kết không hợp lệ.');
const rowFor = token => rows.get(hashSessionToken(token).toString('hex'));

before(async () => {
  for (const key of ['NODE_ENV', 'APP_BASE_URL']) oldEnv[key] = process.env[key];
  process.env.NODE_ENV = 'test';
  process.env.APP_BASE_URL = origin;
  oldHash = await hashPassword('OldPass1!');
  mock.method(notices, 'withNotificationLock', async (key, operation) => operation());
  enqueueSpy = mock.method(notices, 'enqueueResetRequest', async ({ email, eventKey }) => {
    const user = [account, other].find(row => row.email === email && row.status === 'active');
    if (user) pending.set(eventKey, { event_key: eventKey, kind: 'password_reset', user_id: user.user_id,
      email: user.email, created_at: new Date(clock), sent: false, claimed: false });
  });
  insertSpy = mock.method(tokens, 'insertResetToken', async ({ userId, tokenHash, preserveExisting }) => {
    if (!preserveExisting) for (const row of rows.values()) if (row.userId === userId) row.used = true;
    rows.set(tokenHash.toString('hex'), { userId, expires: clock + 1800000, used: false });
  });
  mock.method(tokens, 'invalidateResetToken', async hash => { const row = rows.get(hash.toString('hex')); if (row) row.used = true; });
  mock.method(tokens, 'findUsableResetToken', async hash => {
    const row = rows.get(hash.toString('hex'));
    const user = [account, other].find(user => user.user_id === row?.userId);
    return row && !row.used && row.expires > clock && user?.status === 'active' ? { user_id: row.userId } : null;
  });
  // Adapter nguyên tử trong bộ nhớ; không coi đây là bằng chứng transaction T-SQL.
  mock.method(tokens, 'consumeResetToken', async ({ tokenHash, passwordHash, eventKey }) => {
    const row = rows.get(tokenHash.toString('hex'));
    const user = [account, other].find(user => user.user_id === row?.userId);
    if (!row || row.used || row.expires <= clock || user?.status !== 'active') throw invalidLink();
    for (const item of rows.values()) if (item.userId === row.userId) item.used = true;
    user.password_hash = passwordHash;
    revokedUsers.add(row.userId);
    pending.set(eventKey, { event_key: eventKey, kind: 'password_changed', user_id: row.userId,
      email: user.email, created_at: new Date(clock), sent: false, claimed: false });
    return { eventKey };
  });
  mock.method(notices, 'claimNotification', async id => {
    const row = pending.get(id);
    if (!row || row.sent || row.claimed) return null;
    row.claimed = true;
    row.attempts = (row.attempts || 0) + 1;
    return row;
  });
  mock.method(notices, 'markSent', async id => { pending.get(id).sent = true; });
  mock.method(notices, 'releaseNotification', async id => { pending.get(id).claimed = false; });
  mock.method(notices, 'listPendingNotifications', async () => [...pending.values()].filter(row => !row.sent).map(row => row.event_key));
  mock.method(email, 'sendEmail', async message => {
    if (providerFailure) throw new AppError(502, 'BREVO_API_UNAVAILABLE', 'BREVO_PRIVATE_ERROR_MUST_NOT_LEAK');
    messages.push(message);
    if (receiptOverride !== undefined) return receiptOverride;
    return { accepted: !rejectRecipient, messageId: '<auth-test@example.test>' };
  });
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(() => {
  rows.clear(); pending.clear(); messages.length = 0;
  revokedUsers = new Set(); providerFailure = false; rejectRecipient = false;
  receiptOverride = undefined;
  account = { user_id: 25, email: 'a@example.test', status: 'active', password_hash: oldHash };
  other = { user_id: 26, email: 'b@example.test', status: 'active', password_hash: oldHash };
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  mock.restoreAll();
  for (const key of Object.keys(oldEnv)) {
    if (oldEnv[key] === undefined) delete process.env[key]; else process.env[key] = oldEnv[key];
  }
});
function post(route, body, headers = {}) {
  return fetch(`${base}/api/auth/password-reset${route}`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, ...headers }, body: JSON.stringify(body) });
}
async function issueToken(email = account.email) {
  assert.equal((await post('', { email })).status, 202);
  await retryNotifications({ NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' });
  const url = messages.at(-1).text.match(/http:\/\/localhost:3000\/password-reset\.html\?token=[A-Za-z0-9_-]+/)[0];
  return new URL(url).searchParams.get('token');
}
const complete = token => post('/complete', { token, password: 'NewPass2!', confirm_password: 'NewPass2!' });

test('reset kiểm tra nguồn request và dữ liệu trước truy vấn SQL hoặc email', async () => {
  const beforeFind = enqueueSpy.mock.callCount();
  assert.equal((await post('', { email: account.email }, { Origin: 'null' })).status, 403);
  assert.equal((await post('', { email: 'invalid' })).status, 400);
  assert.equal((await post('', { email: account.email, user_id: 26 })).status, 400);
  assert.equal((await complete('malformed')).status, 400);
  assert.equal(enqueueSpy.mock.callCount(), beforeFind);
  assert.equal(messages.length, 0);
});
test('email chưa đăng ký, active hoặc locked có cùng phản hồi công khai; chuẩn hóa email trước xếp hàng', async () => {
  const beforeInsert = insertSpy.mock.callCount();
  const missing = await post('', { email: 'unknown@example.test' });
  const existing = await post('', { email: ' A@Example.TEST ' });
  account.status = 'locked';
  const locked = await post('', { email: account.email });
  account.status = 'active';
  for (const response of [missing, existing, locked]) {
    assert.equal(response.status, 202);
    assert.deepEqual((await response.json()).data, { requested: true });
  }
  assert.equal(insertSpy.mock.callCount(), beforeInsert);
  assert.equal(messages.length, 0);
  assert.equal(pending.size, 1);
  assert.equal([...pending.values()][0].email, account.email);
});

test('yêu cầu reset chỉ lưu hash; link email dùng một lần và không xuất hiện trong JSON', async () => {
  const response = await post('', { email: account.email });
  const body = await response.json();
  assert.equal(response.status, 202);
  assert.deepEqual(body.data, { requested: true });
  assert.equal(messages.length, 0);
  await retryNotifications({ NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' });
  const rawToken = new URL(messages[0].text.match(/http:\/\/\S+/)[0]).searchParams.get('token');
  assert.match(rawToken, /^[A-Za-z0-9_-]{43}$/);
  assert.ok(rowFor(rawToken));
  assert.equal(rowFor(rawToken).expires, clock + 1800000);
  assert.ok(!JSON.stringify(body).includes(rawToken));
  assert.ok(!messages[0].text.includes('OldPass1!'));
});
test('lỗi Brevo giữ công việc để gửi lại cùng event_key; phản hồi công khai không lộ lỗi provider', async () => {
  providerFailure = true;
  const response = await post('', { email: account.email });
  assert.equal(response.status, 202);
  const publicText = await response.text();
  assert.ok(!publicText.includes('BREVO_PRIVATE_ERROR'));
  const key = [...pending.keys()][0];
  const env = { NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' };
  assert.deepEqual(await retryNotifications(env), { examined: 1, accepted: 0, pending: 1 });
  assert.ok([...rows.values()].every(row => !row.used));
  providerFailure = false;
  rejectRecipient = true;
  assert.deepEqual(await retryNotifications(env), { examined: 1, accepted: 0, pending: 1 });
  rejectRecipient = false;
  assert.deepEqual(await retryNotifications(env), { examined: 1, accepted: 1, pending: 0 });
  assert.equal(pending.size, 1);
  assert.equal([...pending.keys()][0], key);
});

test('mất phản hồi rồi gửi lại giữ liên kết đầu tiên dùng được', async () => {
  receiptOverride = { accepted: false };
  await post('', { email: account.email });
  const env = { NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' };
  await retryNotifications(env);
  const first = messages[0].text.match(/token=([A-Za-z0-9_-]+)/)[1];
  receiptOverride = undefined;
  await retryNotifications(env);
  assert.equal(messages[0].eventKey, messages[1].eventKey);
  assert.equal(rowFor(first).used, false);
  assert.equal((await complete(first)).status, 200);
});

test('auth từ chối receipt chỉ có messageId hoặc accepted=false; vẫn nhận danh sách accepted tương thích', async () => {
  for (const receipt of [null, { messageId: '<not-accepted@example.test>' }, { accepted: false, messageId: '<not-accepted@example.test>' }]) {
    receiptOverride = receipt;
    await assert.rejects(recoveryMail.sendResetLink(account.email, createSessionToken()), error =>
      error.status === 503 && error.code === 'EMAIL_SERVICE_UNAVAILABLE');
  }
  receiptOverride = { accepted: [account.email] };
  await recoveryMail.sendResetLink(account.email, createSessionToken());
  assert.deepEqual(Object.keys(messages.at(-1)).sort(), ['subject', 'text', 'to']);
});

test('lỗi Brevo được chuẩn hóa trước khi thoát khỏi adapter auth', async () => {
  providerFailure = true;
  await assert.rejects(recoveryMail.sendResetLink(account.email, createSessionToken()), error => {
    assert.equal(error.code, 'EMAIL_SERVICE_UNAVAILABLE');
    assert.equal(error.status, 503);
    assert.ok(!JSON.stringify(error).includes('BREVO_PRIVATE_ERROR'));
    return true;
  });
});

test('token không hợp lệ, đã dùng hoặc tại đúng hạn 30 phút không đổi mật khẩu', async () => {
  const token = await issueToken();
  rowFor(token).expires = clock;
  assert.equal((await complete(token)).status, 400);
  rowFor(token).expires = clock + 1;
  rowFor(token).used = true;
  assert.equal((await complete(token)).status, 400);
  assert.equal((await complete(createSessionToken())).status, 400);
  assert.equal(account.password_hash, oldHash);
  assert.equal([...pending.values()].filter(row => row.kind === 'password_changed').length, 0);
});
test('đổi mật khẩu băm lại, thu hồi phiên chính chủ, gửi thông báo không có mật khẩu và không tự login', async () => {
  const token = await issueToken();
  const response = await complete(token);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, { passwordChanged: true, notification: 'pending' });
  await retryNotifications({ NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' });
  assert.equal(await verifyPassword('NewPass2!', account.password_hash), true);
  assert.equal(await verifyPassword('OldPass1!', account.password_hash), false);
  assert.deepEqual([...revokedUsers], [25]);
  assert.equal(other.password_hash, oldHash);
  assert.equal(rowFor(token).used, true);
  assert.match(response.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
  const notice = messages.at(-1);
  assert.match(notice.subject, /đã được thay đổi/);
  assert.ok(!notice.text.includes('NewPass2!'));
  assert.ok(!notice.text.includes(token));
  assert.equal((await complete(token)).status, 400);
});
test('hai xác nhận đồng thời chỉ một lần thành công và một email thông báo', async () => {
  const token = await issueToken();
  const responses = await Promise.all([complete(token), complete(token)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 400]);
  await retryNotifications({ NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' });
  assert.equal([...pending.values()].filter(row => row.kind === 'password_changed').length, 1);
  assert.equal(messages.filter(row => row.subject.includes('đã được thay đổi')).length, 1);
});
test('email thông báo lỗi sau commit giữ mật khẩu mới và outbox để gửi lại', async () => {
  const token = await issueToken();
  providerFailure = true;
  const response = await complete(token);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, { passwordChanged: true, notification: 'pending' });
  assert.equal(await verifyPassword('NewPass2!', account.password_hash), true);
  assert.equal([...pending.values()].find(row => row.kind === 'password_changed').sent, false);
  providerFailure = false;
  const result = await retryNotifications({ NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Test' });
  assert.deepEqual(result, { examined: 1, accepted: 1, pending: 0 });
  const notice = [...pending.values()].find(row => row.kind === 'password_changed');
  assert.equal(notice.sent, true);
  assert.equal(await recoveryMail.deliverRecoveryNotification(notice.event_key), false);
});
test('mật khẩu sai định dạng hoặc xác nhận lệch không tiêu thụ token', async () => {
  const token = await issueToken();
  for (const body of [{ password: 'weak', confirm_password: 'weak' }, { password: 'NewPass2!', confirm_password: 'Different3!' }]) {
    assert.equal((await post('/complete', { token, ...body })).status, 400);
  }
  assert.equal(rowFor(token).used, false);
});
test('script gửi lại từ chối môi trường hoặc DB chưa được xác nhận', async () => {
  await assert.rejects(retryNotifications({ NODE_ENV: 'production' }), /Chỉ chạy/);
  await assert.rejects(retryNotifications({ NODE_ENV: 'development', SQL_DATABASE: 'Test', AUTH_NOTIFICATION_DATABASE_CONFIRM: 'Other' }), /Chỉ chạy/);
});

test('token Customer B chỉ đổi B và không nhận user_id tự khai để chọn người bị đổi', async () => {
  const token = await issueToken(other.email);
  const forged = await post('/complete', { token, password: 'NewPass2!', confirm_password: 'NewPass2!', user_id: account.user_id });
  assert.equal(forged.status, 400);
  assert.equal((await complete(token)).status, 200);
  assert.equal(account.password_hash, oldHash);
  assert.equal(await verifyPassword('NewPass2!', other.password_hash), true);
  assert.deepEqual([...revokedUsers], [26]);
});
