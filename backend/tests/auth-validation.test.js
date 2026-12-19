const { test } = require('node:test');
const assert = require('node:assert/strict');
const registration = require('../src/validators/auth/registration.validator');
const session = require('../src/validators/auth/session.validator');
const { loginAttemptKey } = require('../src/utils/auth/login-key');
const { seedAuth } = require('../scripts/seed-auth');

const valid = { email: ' Khach.A@Example.TEST ', password: 'Abcd123!', display_name: ' Khách A ' };
const invalid = operation => assert.throws(operation, error => error.status === 400 && error.code === 'VALIDATION_ERROR');

// Thử hai đầu khoảng độ dài và từng nhóm ký tự bắt buộc.
test('mật khẩu đăng ký đúng biên 8/16, đủ hoa/thường/số/ký tự đặc biệt', () => {
  for (const password of ['Abcd123!', 'Aa1!' + 'b'.repeat(12), 'Ábcdef1!', 'Aa1!bc😀d']) {
    const parsed = registration.registerAccount({ ...valid, password, confirm_password: password });
    assert.equal(parsed.password, password);
  }
  const sixteen = 'Aa1!' + 'b'.repeat(12);
  assert.equal([...sixteen].length, 16);
  assert.equal(registration.registerAccount({ ...valid, password: sixteen }).password, sixteen);
});

test('từ chối 7/17 ký tự, thiếu từng nhóm và khoảng trắng không thay ký tự đặc biệt', () => {
  for (const password of ['Aa1!' + 'b'.repeat(3), 'Aa1!' + 'b'.repeat(13),
    'abcd123!', 'ABCD123!', 'Abcdefg!', 'Abcd1234', 'Abc123  ', 'Aa1!\nxyz', '\ud800Aa1!bcd']) {
    invalid(() => registration.registerAccount({ ...valid, password }));
  }
});

// Giữ nguyên khoảng trắng trong mật khẩu khi đối chiếu xác nhận.
test('mật khẩu không bị trim; xác nhận lệch bị từ chối', () => {
  const password = ' Abcd12!';
  assert.equal(registration.registerAccount({ ...valid, password }).password, password);
  invalid(() => registration.registerAccount({ ...valid, confirm_password: 'Abcd124!' }));
});

// Kiểm tra cách chuẩn hóa email và dữ liệu hồ sơ trước khi đăng ký.
test('email chuẩn hóa nhất quán, giữ dấu chấm và +tag', () => {
  assert.equal(registration.registerAccount(valid).email, 'khach.a@example.test');
  assert.equal(session.login({ email: valid.email, password: valid.password }).email, 'khach.a@example.test');
  assert.equal(registration.registerAccount({ ...valid, email: 'Khach.A+in@Example.TEST' }).email, 'khach.a+in@example.test');
  for (const email of ['a@@example.test', 'a b@example.test', 'a..b@example.test', '.a@example.test',
    'a@-example.test', 'a@example', 'á@example.test', 'a'.repeat(65) + '@example.test', 'a@' + 'b'.repeat(64) + '.test']) {
    invalid(() => registration.registerAccount({ ...valid, email }));
  }
});

test('tên bắt buộc, điện thoại tùy chọn và từ chối trường hệ thống', () => {
  assert.equal(registration.registerAccount(valid).display_name, 'Khách A');
  assert.equal(registration.registerAccount(valid).phone, null);
  assert.equal(registration.registerAccount({ ...valid, phone: '0900000000' }).phone, '0900000000');
  for (const changes of [{ display_name: '' }, { display_name: 'a'.repeat(101) }, { phone: 900000000 },
    { phone: '1900000000' }, { phone: '0900' }, { role: 'admin' }, { status: 'active' }, { user_id: 27 }]) {
    invalid(() => registration.registerAccount({ ...valid, ...changes }));
  }
});

// Đối chiếu điều kiện đăng nhập với quy tắc mật khẩu.
test('login kiểm tra 8–16 ký tự đủ nhóm và giữ mật khẩu gốc trước so khớp SQL', () => {
  assert.equal(session.login({ email: valid.email, password: ' Abcd123! ' }).password, ' Abcd123! ');
  for (const password of ['wrong', 'abcdefgh', 'ABCDEFGH', '12345678', 'Abcd1234', 'Aa1!' + 'b'.repeat(13)]) {
    invalid(() => session.login({ email: valid.email, password }));
  }
  invalid(() => session.login({ email: valid.email, password: '' }));
  invalid(() => session.login({ email: valid.email, password: 'a'.repeat(1025) }));
  invalid(() => session.login({ email: valid.email, password: valid.password, role: 'admin' }));
  assert.deepEqual(session.logout(undefined), {});
  invalid(() => session.logout({ user_id: 25 }));
});

// Kiểm tra cách tạo khóa đếm lỗi để tránh lưu trực tiếp định danh.
test('khóa đếm là HMAC theo định danh và chỉ hoạt động với cấu hình bí mật', () => {
  const env = { SESSION_SECRET: 'test-only-secret-'.repeat(3) };
  const key = loginAttemptKey('khach.a@example.test', env);
  assert.match(key, /^[a-f0-9]{64}$/);
  assert.equal(loginAttemptKey('khach.a@example.test', env), key);
  assert.notEqual(loginAttemptKey('khach.b@example.test', env), key);
  assert.throws(() => loginAttemptKey('khach.a@example.test', {}), error => error.status === 503);
});

test('seed từ chối production, thiếu cấu hình hoặc xác nhận sai DB trước khi gọi SQL', async () => {
  for (const env of [{ NODE_ENV: 'production' }, {}, {
    NODE_ENV: 'development', SQL_SERVER: 'unused.example.test', SQL_DATABASE: 'TestDb',
    SQL_USER: 'test-only', SQL_PASSWORD: 'test-only', AUTH_SEED_DATABASE_CONFIRM: 'OtherDb',
  }]) await assert.rejects(seedAuth(env), /Chỉ seed/);
});
const { saveAddress } = require('../src/validators/auth/addresses.validator');

// Đối chiếu trường địa chỉ với dữ liệu dùng ở bước thanh toán.
test('sổ địa chỉ nhận mã xã, bỏ quận và ghép thông tin bổ sung theo checkout', () => {
  const address = {
    recipient_name: 'Test Name', phone: '0912345678', province_code: '79',
    ward_code: '26740', street_address: '1 Test Street',
  };
  assert.equal(saveAddress(address).detail, '1 Test Street');
  assert.equal(saveAddress({ ...address, detail: 'Floor 2' }).detail, '1 Test Street, Floor 2');
  assert.equal(saveAddress({...address, phone:'+84 912 345 678'}).phone, '0912345678');
  assert.equal(saveAddress({...address, province_code:'01', ward_code:'00004'}).ward_code, '00004');
  for (const patch of [{ward_code:4}, {ward_code:'1234'}, {district:'Q1'}, {ward:'Tên tự khai'}, {phone:'0123456789'}]) {
    assert.throws(() => saveAddress({...address,...patch}), error => error.status === 400);
  }
  for (const field of ['ward_code', 'street_address']) {
    for (const value of [undefined, null, '', '   ']) {
      assert.throws(() => saveAddress({ ...address, [field]: value }), error => error.status === 400);
    }
  }
  assert.equal(saveAddress({ ...address, street_address: '1'+'a'.repeat(254), detail: 'b'.repeat(253) }).detail.length, 510);
});
