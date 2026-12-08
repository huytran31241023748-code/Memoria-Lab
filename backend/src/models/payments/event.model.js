const db = require("./db-session.model");
// Vũ Huy: nhật ký payment_events. Mọi phản hồi IPN đều được lưu, kể cả lặp hoặc bị từ chối.
// raw_params đã loại chữ ký trước khi gọi hàm này; attempt_id = NULL khi không xác định được lần thử.

async function recordUniquePaymentEvent(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("attemptId", db.sql.Int, data.attemptId ?? null);
  request.input("source", db.sql.VarChar(20), data.source);
  request.input("rawParams", db.sql.NVarChar(db.sql.MAX), JSON.stringify(data.rawParams ?? {}));
  request.input("signatureValid", db.sql.Bit, data.signatureValid);
  request.input("processingResult", db.sql.VarChar(20), data.processingResult);
  request.input("note", db.sql.NVarChar(500), data.note ?? null);
  await request.query(`
    INSERT INTO payment_events (attempt_id, source, received_at, raw_params, signature_valid, processing_result, note)
    VALUES (@attemptId, @source, SYSUTCDATETIME(), @rawParams, @signatureValid, @processingResult, @note)`);
}

module.exports = { recordUniquePaymentEvent };
