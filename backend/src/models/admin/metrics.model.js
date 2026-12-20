// Đọc các nhóm số liệu Dashboard trong cùng transaction và ánh xạ đúng thứ tự tập kết quả SQL.
const fs = require("node:fs");
const path = require("node:path");
const { getPool, sql } = require("../../config/database");
const { AppError } = require("../../utils/app-error");

const DASHBOARD_QUERY = fs.readFileSync(
  path.join(__dirname, "../../../database/queries/admin-dashboard.sql"),
  "utf8",
);

async function readDashboardMetrics(filters) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  let transactionStarted = false;

  try {
    // Giữ mức REPEATABLE_READ trong lúc đọc các tập số liệu; không ghép kết quả từ nhiều lần gọi riêng.
    await transaction.begin(sql.ISOLATION_LEVEL.REPEATABLE_READ);
    transactionStarted = true;
    const request = new sql.Request(transaction);
    request.input("fromUtc", sql.DateTime2(3), filters.fromUtc);
    request.input("toUtc", sql.DateTime2(3), filters.toUtc);
    request.input("fromLocalDate", sql.Char(10), filters.from);
    request.input("toLocalDate", sql.Char(10), filters.to);
    const result = await request.query(DASHBOARD_QUERY);
    // Hợp đồng SQL có 10 tập kết quả theo thứ tự cố định; thiếu tập nào thì báo lỗi nguồn.
    if (!Array.isArray(result.recordsets) || result.recordsets.length !== 10
      || !result.recordsets[0]?.[0] || !result.recordsets[3]?.[0]
      || !Array.isArray(result.recordsets[5]) || !Array.isArray(result.recordsets[6])) {
      throw new AppError(500, "ADMIN_DASHBOARD_QUERY_INVALID", "Truy vấn Dashboard trả về cấu trúc dữ liệu không hợp lệ.");
    }
    await transaction.commit();
    transactionStarted = false;

    return {
      summary: result.recordsets[0][0],
      daily: result.recordsets[1],
      bestSellers: result.recordsets[2],
      waitingSummary: result.recordsets[3][0],
      waitingProducts: result.recordsets[4],
      orderStatuses: result.recordsets[5],
      actionItems: result.recordsets[6],
      heatmap: result.recordsets[7],
      vouchers: result.recordsets[8],
      reviews: result.recordsets[9],
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        error.rollbackError = rollbackError;
      }
    }
    throw error;
  }
}

module.exports = { readDashboardMetrics, DASHBOARD_QUERY };
