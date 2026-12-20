const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../src/utils/auth/password');
const { createSessionToken, hashSessionToken } = require('../src/utils/auth/session-token');

// So sánh hai lần băm cùng mật khẩu và kiểm tra khả năng xử lý ký tự có dấu.
test('mật khẩu có salt riêng, so khớp Unicode và giữ nguyên khoảng trắng', async () => {
  const password = '  Kỷ niệm của chúng mình  ';
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.ok(first.length <= 255);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword(password.trim(), first), false);
  assert.equal(await verifyPassword('Mật khẩu không đúng', first), false);
});

// Loại chuỗi băm sai cấu trúc trước khi thực hiện phép tính tốn tài nguyên.
test('hash sai định dạng/tham số không được chạy như cấu hình KDF tùy ý', async () => {
  for (const record of [null, '', 'plain text', 'scrypt$v1$999999999$8$1$a$b', 'x'.repeat(256)]) {
    assert.equal(await verifyPassword('Mật khẩu thử nghiệm', record), false);
  }
});

// Kiểm tra giới hạn xử lý đồng thời và khả năng tiếp nhận yêu cầu tiếp theo.
test('giới hạn số phép băm đồng thời và giải phóng sau khi hoàn tất', async () => {
  const pending = [hashPassword('Mật khẩu kiểm thử A'), hashPassword('Mật khẩu kiểm thử B')];
  await assert.rejects(hashPassword('Mật khẩu kiểm thử C'), error => error.status === 503 && error.code === 'AUTH_BUSY');
  await Promise.all(pending);
  assert.ok(await hashPassword('Mật khẩu kiểm thử D'));
});

// Thử mã phiên hợp lệ và các biến thể sai định dạng.
test('mã phiên ngẫu nhiên được kiểm tra định dạng trước khi chuyển thành hash 32 byte', () => {
  const first = createSessionToken();
  const second = createSessionToken();
  assert.notEqual(first, second);
  const hash = hashSessionToken(first);
  assert.equal(hash.length, 32);
  assert.deepEqual(hashSessionToken(first), hash);
  assert.notDeepEqual(hashSessionToken(second), hash);
  for (const value of [null, '', '1', first + '=', first + ';role=admin', '../private']) {
    assert.equal(hashSessionToken(value), null);
  }
});
