const { closePool, sql } = require('../src/config/database');
const { validateSeedEnvironment, openConfirmedDatabase, readSeedSql } = require('./auth-seed-support');

async function seedAuthAddresses(env = process.env) {
  validateSeedEnvironment(env);
  if (typeof env.AUTH_SEED_PROVINCE_CODE !== 'string' || !env.AUTH_SEED_PROVINCE_CODE.trim()
    || env.AUTH_SEED_PROVINCE_CODE.trim().length>128 || /\p{Cc}/u.test(env.AUTH_SEED_PROVINCE_CODE)) {
    throw new Error('Cần AUTH_SEED_PROVINCE_CODE từ danh mục đã được nhóm công bố.');
  }
  const pool = await openConfirmedDatabase(env);
  const result = await pool.request()
    .input('expected_database', sql.NVarChar(128), env.AUTH_SEED_DATABASE_CONFIRM)
    .input('province_code', sql.NVarChar(128), env.AUTH_SEED_PROVINCE_CODE.trim())
    .query(readSeedSql('auth-seed-addresses.sql'));
  if (result.recordset?.length!==2) throw new Error('Chưa xác nhận đủ hai ID địa chỉ; đối chiếu dữ liệu trước khi chạy lại.');
  return result.recordset.map(({ address_id, user_id, province_code, is_default }) => ({ address_id, user_id, province_code, is_default }));
}
if (require.main === module) {
  seedAuthAddresses().then(fixtures => console.log(JSON.stringify({ fixtures })))
    .catch(() => { console.error('AUTH_ADDRESS_SEED_FAILED: kiểm tra quyền, schema, mã tỉnh và dữ liệu đã có; không chia sẻ log SQL thô.'); process.exitCode=1; })
    .finally(closePool);
}
module.exports = { seedAuthAddresses };
