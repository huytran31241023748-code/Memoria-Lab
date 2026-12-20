const { getPool } = require('../config/database');
// Truy vấn nhẹ để xác nhận kết nối SQL phản hồi, không dùng kết quả này để kết luận schema đã đầy đủ.
async function probeDatabase() {
  const pool = await getPool();
  await pool.request().query('SELECT 1 AS connection_ok');
}
module.exports = { probeDatabase };
