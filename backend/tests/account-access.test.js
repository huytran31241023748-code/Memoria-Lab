const { test } = require('node:test');
const assert = require('node:assert/strict');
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
test('OAuth ràng buộc phiên, nhà cung cấp và mã xác minh Google', async t => {
  Object.assign(process.env, { GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'secret',
    FACEBOOK_APP_ID: 'test', FACEBOOK_APP_SECRET: 'secret', FACEBOOK_GRAPH_VERSION: 'v23.0' });
  const origin = 'http://localhost:3000';
  const flow = social.start('google', 'register', origin, null);
  const state = new URL(flow.url).searchParams.get('state');
  assert.equal(new URL(flow.url).searchParams.get('prompt'), 'select_account');
  const query = { state, code: 'mock' };
  const request = t.mock.method(global, 'fetch', async (_, options) =>
    Response.json(options.body ? { access_token: 'mock' } : { sub: '123', email_verified: true }));
  // Đổi phiên hoặc nhà cung cấp phải bị từ chối trước khi gọi API bên ngoài.
  await assert.rejects(social.exchange('google', origin, flow.cookie, query, 'changed'));
  await assert.rejects(social.exchange('facebook', origin, flow.cookie, query, null));
  assert.equal(request.mock.callCount(), 0);
  const result = await social.exchange('google', origin, flow.cookie, query, null);
  assert.equal(result.subject, '123');
  assert.equal(request.mock.calls[0].arguments[1].body.get('code_verifier'), flow.cookie.split('.')[1]);
});

// Thử trường hợp email đã tồn tại nhưng chưa liên kết danh tính bên ngoài.
test('Không tự liên kết Google trùng email hoặc đăng nhập Facebook chưa liên kết', async t => {
  t.mock.method(transactions, 'authTransaction', fn => fn({}));
  t.mock.method(store, 'identity', async () => null);
  t.mock.method(accounts, 'findAccountByEmail', async () => ({ user_id: 1, role: 'admin' }));
  await assert.rejects(social.complete({ name: 'google', mode: 'register', subject: '1',
    profile: { email: 'qa@gmail.com', email_verified: true } }, null), { code: 'EMAIL_IN_USE' });
  await assert.rejects(social.complete({ name: 'facebook', mode: 'login', subject: '1' }, null), { code: 'UNLINKED' });
  await assert.rejects(social.complete({ name: 'google', mode: 'login', subject: '1' }, null), { code: 'UNLINKED' });
});
