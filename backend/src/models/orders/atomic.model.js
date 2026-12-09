const crypto = require("node:crypto");
const { getPool, sql } = require("../../config/database");
// Quyên: khối giao dịch nguyên vẹn cho tạo đơn (và các thao tác đơn sau này: hủy, gửi bản sửa).

// Chạy công việc như một khối nguyên vẹn.
// - Bình thường (gọi từ API): tự mở transaction, thành công commit, lỗi rollback.
// - Khi bên gọi đã có transaction (script kiểm thử): dùng SAVE TRANSACTION để lỗi chỉ hoàn tác phần tạo đơn.
async function runAtomic(outer, work) {
  if (outer) {
    const savepoint = `checkout_${crypto.randomBytes(4).toString("hex")}`;
    await new sql.Request(outer).query(`SAVE TRANSACTION ${savepoint}`);
    try {
      return await work(outer);
    } catch (error) {
      await new sql.Request(outer).query(`ROLLBACK TRANSACTION ${savepoint}`).catch(() => {});
      throw error;
    }
  }
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    const result = await work(transaction);
    await transaction.commit();
    return result;
  } catch (error) {
    await transaction.rollback().catch(() => {});
    throw error;
  }
}

module.exports = { runAtomic };
