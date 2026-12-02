const { getPool } = require('../config/database');
async function probeDatabase() {
  const pool = await getPool();
  await pool.request().query('SELECT 1 AS connection_ok');
}
module.exports = { probeDatabase };
