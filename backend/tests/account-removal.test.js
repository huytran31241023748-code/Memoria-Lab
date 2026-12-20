const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const service = require('../src/services/auth/account-removal.service');
const store = require('../src/models/auth/account-removal.model');
const accounts = require('../src/models/auth/account.model');
const mail = require('../src/services/email.service');
const { hashPassword } = require('../src/utils/auth/password');
// Phiên thử chỉ có dữ liệu giả và không kết nối tài khoản thật.
const owner = {
  user: { id: 12, role: 'customer' },
  auth: { profile: { id: 12, email: 'owner@example.test' }, session: { tokenHash: Buffer.alloc(32, 1) } }
};

// Thử phiên sai vai trò và biểu mẫu tự khai thông tin chủ tài khoản.
test('Chỉ chủ phiên khách được gửi yêu cầu, không nhận email hay mã chủ từ biểu mẫu', async () => {
  for (const operation of [service.unlink, service.requestCode, service.remove]) {
    await assert.rejects(operation({ ...owner, user: { id: 12, role: 'admin' } }), { code: 'FORBIDDEN' });
    await assert.rejects(operation({ ...owner, body: { user_id: 3, email: 'other@example.test' } }), { code: 'VALIDATION_ERROR' });
  }
});

// Đối chiếu cả mật khẩu sai và đúng trước khi cho phép ghi thay đổi.
test('Chỉ gỡ Google sau khi xác nhận đúng mật khẩu Memoria Lab', async t => {
  const password_hash = await hashPassword('Example1!');
  t.mock.method(accounts, 'findOwnPassword', async () => ({ password_hash }));
  const unlink = t.mock.method(store, 'unlink', async () => true);
  const tryPassword = current_password => service.unlink({ ...owner, body: { current_password } });
  await assert.rejects(tryPassword('Example2!'), { code: 'CURRENT_PASSWORD_INVALID' });
  assert.equal(unlink.mock.callCount(), 0);
  assert.deepEqual(await tryPassword('Example1!'), { unlinked: true });
  assert.equal(unlink.mock.calls[0].arguments[0].id, 12);
});

// Mô phỏng hộp thư và đổi phiên để kiểm tra mã chỉ dùng được ở phiên yêu cầu.
test('Mã xóa gửi về email của phiên, không dùng được từ phiên khác', async t => {
  process.env.SESSION_SECRET = 't'.repeat(32);
  let digest, otp;
  t.mock.method(store, 'reserve', async (_, value) => { digest = value; return true; });
  t.mock.method(mail, 'sendEmail', async message => {
    assert.equal(message.to, owner.auth.profile.email);
    otp = message.text.match(/\d{6}/)[0];
    assert.ok(message.html.includes(otp));
    assert.match(message.html, /Xác nhận xóa tài khoản/);
  });
  t.mock.method(store, 'remove', async (_, value) => digest.equals(value));
  assert.deepEqual(await service.requestCode({ ...owner, body: {} }), { sent: true });
  const auth = { ...owner.auth, session: { tokenHash: Buffer.alloc(32, 2) } };
  await assert.rejects(service.remove({ ...owner, auth, body: { otp } }), { code: 'INVALID_DELETE_OTP' });
  assert.deepEqual(await service.remove({ ...owner, body: { otp } }), { deleted: true });
});

// Thao tác trên biểu mẫu thật với API giả để kiểm tra các bước xác nhận.
test('Popup xóa chờ xác nhận, cho hủy và thử lại, chặn gửi trùng', async t => {
  const { mountRemoval } = await import('../../js/account/removal.js');
  const dom = new JSDOM(readFileSync(resolve(__dirname, '../../account.html'), 'utf8'));
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  const find = s => doc.querySelector(s);
  const dialog = find('[data-removal-dialog]');
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.dispatchEvent(new dom.window.Event('close')); };
  // Ghi lại yêu cầu để phát hiện gửi lặp hoặc xóa ngay khi mở hộp thoại.
  const calls = [];
  let destination;
  mountRemoval(doc, async (path, options) => {
    calls.push([path, options.method]);
    if (path.endsWith('deletion-code')) return { success: true, data: { sent: true } };
    if (JSON.parse(options.body).otp !== '012345') throw Object.assign(new Error('Sai mã'), { status: 400 });
    return { success: true, data: { deleted: true } };
  }, url => { destination = url; });
  const click = () => find('[data-delete-account]').click();
  const submit = () => dialog.querySelector('[type=submit]').click();
  const tick = () => new Promise(done => setImmediate(done));
  find('[data-social=link]').dispatchEvent(new dom.window.Event('memoria:unlink-google'));
  assert.equal(find('#unlink-password').disabled, false);
  find('[data-cancel-removal]').click();
  click();
  assert.equal(dialog.open, true);
  find('[data-cancel-removal]').click();
  assert.equal(calls.length, 0);
  click();
  submit();
  submit();
  await tick();
  assert.deepEqual(calls, [['auth/me/deletion-code', 'POST']]);
  // Nhập sai rồi sửa ngay trong hộp thoại trước khi chuyển về đăng nhập.
  find('#delete-otp').value = '999999';
  submit();
  await tick();
  assert.equal(dialog.querySelector('[role=alert]').textContent, 'Sai mã');
  find('#delete-otp').value = '012345';
  submit();
  await tick();
  assert.equal(dialog.open, false);
  assert.equal(destination, 'login.html?deleted=1');
});
