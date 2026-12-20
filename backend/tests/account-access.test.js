const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../src/app');
const socialController = require('../src/controllers/auth/social.controller');
const social = require('../src/services/auth/social.service');
const registration = require('../src/services/auth/registration.service');
const store = require('../src/models/auth/identity.model');
const accounts = require('../src/models/auth/account.model');
const transactions = require('../src/models/auth/transaction');
const mail = require('../src/services/email.service');

// Mô phỏng kho mã và hộp thư để kiểm tra thời điểm tạo tài khoản mà không gửi thư thật.
test('Brevo: chỉ tạo Customer sau khi xác nhận đúng mã', async t => {
  process.env.REGISTRATION_OTP = 'true';
  process.env.SESSION_SECRET = 'a'.repeat(40);
  let digest, code;
  t.mock.method(accounts, 'findAccountByEmail', async () => null);
  t.mock.method(transactions, 'authTransaction', fn => fn({}));
  t.mock.method(store, 'reserve', async (_, value) => { digest = value; return true; });
  t.mock.method(store, 'consume', async (_, value) => digest.equals(value));
  t.mock.method(mail, 'sendEmail', async msg => { code = msg.text.match(/\d{6}/)[0]; });
  const insert = t.mock.method(accounts, 'insertAccount', async () => ({ user_id: 1, role: 'customer' }));
  const body = { email: 'qa@example.test', display_name: 'QA', password: 'Testing1!' };
  // Thử lần lượt yêu cầu mã, nhập sai và nhập đúng. Chỉ bước cuối mới được ghi tài khoản.
  assert.equal(await registration.registerAccount({ body }), null);
  await assert.rejects(registration.registerAccount({ body: { ...body, otp: code === '000000' ? '111111' : '000000' } }), { code: 'OTP_INVALID' });
  assert.equal(insert.mock.callCount(), 0);
  assert.equal((await registration.registerAccount({ body: { ...body, otp: code } })).role, 'customer');
});

// Kiểm tra yêu cầu chọn tài khoản Google và giá trị đối chiếu của luồng OAuth.
test('OAuth Google ràng buộc phiên và mã xác minh', async t => {
  Object.assign(process.env, { GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'secret' });
  const origin = 'http://localhost:3000';
  const flow = social.start('register', origin, null);
  const authorizationUrl = new URL(flow.url);
  const state = authorizationUrl.searchParams.get('state');
  assert.equal(authorizationUrl.searchParams.get('prompt'), 'select_account');
  assert.equal(authorizationUrl.searchParams.get('redirect_uri'), origin + '/api/auth/social/google/callback');
  const query = { state, code: 'mock' };
  const request = t.mock.method(global, 'fetch', async (_, options) =>
    Response.json(options.body ? { access_token: 'mock' } : { sub: '123', email_verified: true }));
  // Đổi phiên phải bị từ chối trước khi gọi Google.
  await assert.rejects(social.exchange(origin, flow.cookie, query, 'changed'));
  assert.equal(request.mock.callCount(), 0);
  const result = await social.exchange(origin, flow.cookie, query, null);
  assert.equal(result.subject, '123');
  assert.equal(request.mock.calls[0].arguments[1].body.get('code_verifier'), flow.cookie.split('.')[1]);
});

// Thử trường hợp email đã tồn tại nhưng chưa liên kết danh tính bên ngoài.
test('Không tự liên kết Google trùng email hoặc đăng nhập tài khoản chưa liên kết', async t => {
  t.mock.method(transactions, 'authTransaction', fn => fn({}));
  t.mock.method(store, 'identity', async () => null);
  t.mock.method(accounts, 'findAccountByEmail', async () => ({ user_id: 1, role: 'admin' }));
  await assert.rejects(social.complete({ mode: 'register', subject: '1',
    profile: { email: 'qa@gmail.com', email_verified: true } }, null), { code: 'EMAIL_IN_USE' });
  await assert.rejects(social.complete({ mode: 'login', subject: '1' }, null), { code: 'UNLINKED' });
});

test('API chỉ hiển thị Google và bỏ qua liên kết Facebook đã lưu', async t => {
  t.mock.method(social, 'googleConfig', () => ({}));
  const providers = t.mock.method(store, 'providers', async () => ['google', 'facebook']);
  let payload;
  const response = { json: value => { payload = value; } };
  socialController.status({}, response);
  assert.deepEqual(payload.data.providers, ['google']);
  await socialController.linked({ user: { id: 42 } }, response);
  assert.equal(providers.mock.calls[0].arguments[0], 42);
  assert.deepEqual(payload.data, { providers: ['google'], linked: ['google'] });
});

test('API đã gỡ cả điểm bắt đầu và callback Facebook', async t => {
  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/auth/social/facebook`;
  const start = await fetch(url + '/start', { method: 'POST' });
  const callback = await fetch(url + '/callback', { redirect: 'manual' });
  assert.equal(start.status, 404);
  assert.equal(callback.status, 404);
});
