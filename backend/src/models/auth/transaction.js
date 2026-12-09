const database = require('../../config/database');
const { sql, authStorageError } = require('./query');

async function authTransaction(operation) {
  let transaction;
  try {
    transaction = new sql.Transaction(await database.getPool());
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    const result = await operation(transaction);
    await transaction.commit();
    return result;
  } catch (error) {
    if (transaction) await transaction.rollback().catch(() => {});
    throw authStorageError(error);
  }
}
module.exports = { authTransaction };
