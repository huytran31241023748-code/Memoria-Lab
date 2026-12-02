const { getPool, closePool } = require('../src/config/database');
(async () => {
  try {
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS connection_ok');
    console.log('Kết nối SQL Server thành công. Chưa xác nhận schema hoặc chức năng thương mại.');
  } catch {
    console.error('Không kết nối được SQL Server. Kiểm tra backend/.env, dịch vụ SQL, TCP/IP, cổng và chứng chỉ.');
    process.exitCode = 1;
  } finally { await closePool(); }
})();
