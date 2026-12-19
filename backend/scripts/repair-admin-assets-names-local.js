// Trình sửa tên dùng dữ liệu hiện có, không chạy lại seed baseline; đọc SQL bằng UTF-8 nghiêm ngặt.
const fs = require('node:fs');
const path = require('node:path');
const { getPool, closePool } = require('../src/config/database');

function readUtf8Sql(file) {
  return new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(file));
}

async function repair() {
  const query = readUtf8Sql(path.join(__dirname, '../database/migrations/admin-assets-template-names.local.sql'));
  const pool = await getPool();
  const result = await pool.request().batch(query);
  console.log(JSON.stringify({ database: 'MemoriaLab_CuongGD3_AdminAssets', repaired: result.recordset[0].repaired }));
}

if (require.main === module) {
  repair().catch(error => {
    console.error('ADMIN_ASSETS_NAME_REPAIR_FAILED:', error.code || 'SQL_ERROR');
    process.exitCode = 1;
  }).finally(closePool);
}

module.exports = { readUtf8Sql };
