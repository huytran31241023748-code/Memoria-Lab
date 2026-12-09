const { getPool, sql } = require("../../config/database");
const { AppError } = require("../../utils/app-error");
// Vũ Huy: điểm dùng chung cho các model payments/shipping.
// Dùng pool/transaction do lớp kết nối của Yến cung cấp; không tạo pool riêng.

// Tạo request trên transaction đang mở (nếu có) hoặc trên pool.
async function createRequest(transaction) {
  if (transaction) return new sql.Request(transaction);
  const pool = await getPool();
  return pool.request();
}

// Nếu người gọi đã truyền transaction (ví dụ transaction tạo đơn của Quyên) thì
// chạy trên đó và KHÔNG commit/rollback. Nếu không có, mở transaction riêng.
async function runInTransaction(transaction, work) {
  if (transaction) return work(transaction);
  const pool = await getPool();
  const own = new sql.Transaction(pool);
  await own.begin();
  try {
    const result = await work(own);
    await own.commit();
    return result;
  } catch (error) {
    await own.rollback().catch(() => {});
    throw error;
  }
}

function requireTransaction(transaction, operation) {
  if (!transaction) {
    throw new AppError(500, "TRANSACTION_REQUIRED", `Thao tác ${operation} phải chạy trong transaction tạo đơn.`);
  }
}

module.exports = { createRequest, runInTransaction, requireTransaction, sql };
