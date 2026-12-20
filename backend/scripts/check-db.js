// Kiểm tra khả năng kết nối giữa backend và SQL Server.
const { getPool, closePool } = require('../src/config/database');
(async () => {
  try {
    // Khởi tạo kết nối và thực hiện truy vấn kiểm tra.
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS connection_ok');
    // Xác nhận kết nối thành công, không đồng nghĩa schema
    // hoặc các chức năng nghiệp vụ đã hoạt động đầy đủ.
    console.log('Kết nối SQL Server thành công. Chưa xác nhận schema hoặc chức năng thương mại.');
  } catch {
    // Thông báo lỗi và hướng dẫn kiểm tra cấu hình kết nối
    console.error('Không kết nối được SQL Server. Kiểm tra backend/.env, dịch vụ SQL, TCP/IP, cổng và chứng chỉ.');
    process.exitCode = 1;
  } finally { await closePool(); }
})();
