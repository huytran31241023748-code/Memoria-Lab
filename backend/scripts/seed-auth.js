const { closePool, sql } = require('../src/config/database');
const { validateSeedEnvironment, openConfirmedDatabase, readSeedSql } = require('./auth-seed-support');
const { newPassword } = require('../src/validators/auth/input-rules');
const { hashPassword } = require('../src/utils/auth/password');

async function seedAuth(env = process.env) {
  validateSeedEnvironment(env);
  const passwords = [env.AUTH_SEED_CUSTOMER_A_PASSWORD, env.AUTH_SEED_CUSTOMER_B_PASSWORD, env.AUTH_SEED_ADMIN_PASSWORD];
  for (const password of passwords) newPassword(password);
  if (new Set(passwords).size !== 3) throw new Error('Ba tài khoản thử cần mật khẩu riêng.');
  const pool = await openConfirmedDatabase(env);
  const hashes = [];
  for (const password of passwords) hashes.push(await hashPassword(password));
  const result = await pool.request()
    .input('expected_database', sql.NVarChar(128), env.AUTH_SEED_DATABASE_CONFIRM)
    .input('customer_a_hash', sql.VarChar(255), hashes[0])
    .input('customer_b_hash', sql.VarChar(255), hashes[1])
    .input('admin_hash', sql.VarChar(255), hashes[2])
    .query(readSeedSql('auth-seed-accounts.sql'));
  // Chỉ công bố ID SQL cấp, email giả và role; không trả mật khẩu/hash.
  if (result.recordset?.length!==3) throw new Error('Chưa xác nhận đủ ba ID tài khoản; đối chiếu dữ liệu trước khi chạy lại.');
  return result.recordset.map(({ user_id, email, role }) => ({ user_id, email, role }));
}

if (require.main === module) {
  seedAuth().then(fixtures => {
    console.log(JSON.stringify({ fixtures }));
  }).catch(() => {
    console.error('AUTH_SEED_FAILED: kiểm tra quyền chạy, schema, dữ liệu đã có và cấu hình riêng. Không chia sẻ secret/log SQL thô.');
    process.exitCode = 1;
  }).finally(closePool);
}

module.exports = { seedAuth };
