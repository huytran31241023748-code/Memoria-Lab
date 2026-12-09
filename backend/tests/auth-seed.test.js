const { test } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../src/config/database');
const { seedAuth } = require('../scripts/seed-auth');
const { seedAuthAddresses } = require('../scripts/seed-auth-addresses');
const { verifyPassword } = require('../src/utils/auth/password');
const valid = {
  NODE_ENV: 'development', SQL_SERVER: 'unused.example.test', SQL_DATABASE: 'FixtureDb',
  SQL_USER: 'fixture', SQL_PASSWORD: 'not-a-real-password', AUTH_SEED_DATABASE_CONFIRM: 'FixtureDb',
  AUTH_SEED_CUSTOMER_A_PASSWORD: 'FixtureA1!', AUTH_SEED_CUSTOMER_B_PASSWORD: 'FixtureB2!', AUTH_SEED_ADMIN_PASSWORD: 'FixtureC3!',
};
function fakePool(actualName, fixtures, calls) {
  return { request() {
    const parameters = {};
    return {
      input(name, type, value) { parameters[name] = value; return this; },
      async query(sql) {
        if (sql === 'SELECT DB_NAME() AS database_name;') return { recordset: [{ database_name: actualName }] };
        calls.push({ sql, parameters });
        return { recordset: fixtures };
      },
    };
  } };
}
test('seed tài khoản bind hash đúng thuật toán và trả ID SQL cấp, không công bố mật khẩu/hash', async t => {
  const calls = [];
  const fixtures = [{ user_id: 101, email: 'khach.a@example.test', role: 'customer' },
    { user_id: 103, email: 'khach.b@example.test', role: 'customer' },
    { user_id: 109, email: 'admin.qa@example.test', role: 'admin' }];
  t.mock.method(database, 'getPool', async () => fakePool('FixtureDb', fixtures, calls));
  const result = await seedAuth(valid);
  assert.deepEqual(result, fixtures);
  assert.equal(calls.length, 1);
  const parameters = calls[0].parameters;
  assert.equal(parameters.expected_database, 'FixtureDb');
  for (const [key, value] of [['customer_a_hash', valid.AUTH_SEED_CUSTOMER_A_PASSWORD],
    ['customer_b_hash', valid.AUTH_SEED_CUSTOMER_B_PASSWORD], ['admin_hash', valid.AUTH_SEED_ADMIN_PASSWORD]]) {
    assert.match(parameters[key], /^scrypt\$v1\$131072\$8\$1\$/);
    assert.equal(await verifyPassword(value, parameters[key]), true);
    assert.ok(!JSON.stringify(result).includes(value));
    assert.ok(!JSON.stringify(result).includes(parameters[key]));
  }
  assert.match(calls[0].sql, /khach\.a@example\.test/);
  assert.ok(!calls[0].sql.includes(valid.AUTH_SEED_CUSTOMER_A_PASSWORD));
});
test('DB kết nối khác xác nhận thì cả hai seed dừng trước ghi dữ liệu', async t => {
  const calls = [];
  t.mock.method(database, 'getPool', async () => fakePool('OtherDatabase', [], calls));
  await assert.rejects(seedAuth(valid), /không khớp/);
  await assert.rejects(seedAuthAddresses({ ...valid, AUTH_SEED_PROVINCE_CODE: 'provided-by-group' }), /không khớp/);
  assert.equal(calls.length, 0);
});
test('mật khẩu thiếu/sai hoặc trùng giữa tài khoản bị từ chối trước kết nối', async t => {
  const connection = t.mock.method(database, 'getPool', async () => { throw new Error('Không được kết nối'); });
  for (const change of [{ AUTH_SEED_CUSTOMER_A_PASSWORD: undefined }, { AUTH_SEED_CUSTOMER_A_PASSWORD: 'weak' },
    { AUTH_SEED_ADMIN_PASSWORD: valid.AUTH_SEED_CUSTOMER_A_PASSWORD }]) {
    await assert.rejects(seedAuth({ ...valid, ...change }));
  }
  assert.equal(connection.mock.callCount(), 0);
});
test('seed địa chỉ yêu cầu mã tỉnh được cấp, không tự tạo mã, trả ID/tham chiếu từ SQL', async t => {
  const calls = [];
  const fixtures = [{ address_id: 201, user_id: 101, province_code: 'group-code', is_default: true },
    { address_id: 202, user_id: 103, province_code: 'group-code', is_default: true }];
  const connection = t.mock.method(database, 'getPool', async () => fakePool('FixtureDb', fixtures, calls));
  await assert.rejects(seedAuthAddresses(valid), /AUTH_SEED_PROVINCE_CODE/);
  assert.equal(connection.mock.callCount(), 0);
  assert.deepEqual(await seedAuthAddresses({ ...valid, AUTH_SEED_PROVINCE_CODE: ' group-code ' }), fixtures);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].parameters.province_code, 'group-code');
  assert.equal(calls[0].parameters.expected_database, 'FixtureDb');
});
test('lỗi/đã có dữ liệu từ SQL được báo thất bại, không giả seed thành công', async t => {
  t.mock.method(database, 'getPool', async () => ({ request() {
    return { input() { return this; }, async query(sql) {
      if (sql === 'SELECT DB_NAME() AS database_name;') return { recordset: [{ database_name: 'FixtureDb' }] };
      throw new Error('Fixture already exists');
    } };
  } }));
  await assert.rejects(seedAuthAddresses({ ...valid, AUTH_SEED_PROVINCE_CODE: 'group-code' }), /already exists/);
});
