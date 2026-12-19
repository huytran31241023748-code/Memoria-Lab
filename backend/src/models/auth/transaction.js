const database = require('../../config/database');
const { sql, authStorageError } = require('./query');

async function authTransaction(operation) {
  let transaction;
  try {
    // Dùng mức cô lập SERIALIZABLE để các giao dịch đồng thời không cùng chấp nhận một trạng thái cũ.
    transaction = new sql.Transaction(await database.getPool());
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    const result = await operation(transaction);
    // Chỉ xác nhận giao dịch sau khi toàn bộ thao tác hoàn tất.
    await transaction.commit();
    return result;
  } catch (error) {
    // Nếu hoàn tác cũng gặp lỗi, vẫn giữ nguyên nguyên nhân thất bại ban đầu.
    if (transaction) await transaction.rollback().catch(() => {});
    throw authStorageError(error);
  }
}
module.exports = { authTransaction };
