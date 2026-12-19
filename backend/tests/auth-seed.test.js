const { test } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../src/config/database');
const { seedAuth } = require('../scripts/seed-auth');
const { verifyPassword } = require('../src/utils/auth/password');
const valid = {
  NODE_ENV: 'development', SQL_SERVER: 'unused.example.test', SQL_DATABASE: 'FixtureDb',
  SQL_USER: 'fixture', SQL_PASSWORD: 'not-a-real-password', AUTH_SEED_DATABASE_CONFIRM: 'FixtureDb',
  AUTH_SEED_CUSTOMER_A_PASSWORD: 'FixtureA1!', AUTH_SEED_CUSTOMER_B_PASSWORD: 'FixtureB2!', AUTH_SEED_ADMIN_PASSWORD: 'FixtureC3!',
};
// Mô phỏng kết nối SQL để kiểm tra tên cơ sở dữ liệu và các tham số được truyền.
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
// Kiểm tra dữ liệu mẫu chỉ sử dụng mật khẩu đã băm khi ghi xuống SQL.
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
// Dừng trước khi ghi nếu tên cơ sở dữ liệu thực tế khác tên đã xác nhận.
test('DB kết nối khác xác nhận thì seed tài khoản dừng trước ghi dữ liệu', async t => {
  const calls = [];
  t.mock.method(database, 'getPool', async () => fakePool('OtherDatabase', [], calls));
  await assert.rejects(seedAuth(valid), /không khớp/);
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
// Bảo vệ dữ liệu có sẵn khi chạy lại bước tạo tài khoản mẫu.
test('lỗi hoặc dữ liệu có sẵn không bị seed tài khoản ghi đè', async t => {
  t.mock.method(database, 'getPool', async () => ({ request() {
    return { input() { return this; }, async query(sql) {
      if (sql === 'SELECT DB_NAME() AS database_name;') return { recordset: [{ database_name: 'FixtureDb' }] };
      throw new Error('Fixture already exists');
    } };
  } }));
  await assert.rejects(seedAuth(valid), /already exists/);
});
