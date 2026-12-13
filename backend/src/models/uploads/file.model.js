const { getPool, sql } = require("../../config/database");
const COLUMNS = "file_id, user_id, purpose, storage_key, mime_type, size_bytes, width, height, status, created_at, deleted_at";

async function createRequest() {
  const pool = await getPool();
  return pool.request();
}

async function insertFileMetadata(data, transaction) {
  const request = transaction ? new sql.Request(transaction) : await createRequest();
  request.input("userId", sql.Int, data.userId);
  request.input("purpose", sql.VarChar(20), data.purpose);
  request.input("storageKey", sql.NVarChar(512), data.storageKey);
  request.input("mimeType", sql.VarChar(100), data.mimeType);
  request.input("sizeBytes", sql.BigInt, data.sizeBytes);
  const result = await request.query(`
    INSERT INTO dbo.files (user_id, purpose, storage_key, mime_type, size_bytes, status)
    OUTPUT INSERTED.${COLUMNS.split(", ").join(", INSERTED.")}
    VALUES (@userId, @purpose, @storageKey, @mimeType, @sizeBytes, 'pending')`);
  return result.recordset[0];
}

async function findOwnedFile(data, transaction) {
  const request = transaction ? new sql.Request(transaction) : await createRequest();
  request.input("fileId", sql.Int, data.fileId);
  request.input("userId", sql.Int, data.userId);
  const purposeFilter = data.purposes?.length
    ? `AND purpose IN (${data.purposes.map((purpose, index) => {
      request.input(`purpose${index}`, sql.VarChar(20), purpose);
      return `@purpose${index}`;
    }).join(", ")})`
    : "";
  const statusFilter = data.statuses?.length
    ? `AND status IN (${data.statuses.map((status, index) => {
      request.input(`status${index}`, sql.VarChar(20), status);
      return `@status${index}`;
    }).join(", ")})`
    : "";
  const result = await request.query(`
    SELECT ${COLUMNS} FROM dbo.files ${transaction ? "WITH (UPDLOCK, HOLDLOCK)" : ""}
    WHERE file_id = @fileId AND user_id = @userId AND deleted_at IS NULL ${purposeFilter} ${statusFilter}`);
  return result.recordset[0] || null;
}

async function claimFileVerification({ fileId, userId, purpose, verificationToken }) {
  const request = await createRequest();
  request.input("fileId", sql.Int, fileId).input("userId", sql.Int, userId)
    .input("purpose", sql.VarChar(20), purpose).input("token", sql.UniqueIdentifier, verificationToken);
  const result = await request.query(`
    UPDATE dbo.files SET status='verifying', verification_token=@token,
      verification_until=DATEADD(MINUTE, 5, SYSUTCDATETIME())
    WHERE file_id=@fileId AND user_id=@userId AND purpose=@purpose AND deleted_at IS NULL
      AND (status IN ('pending','unavailable') OR
        (status='verifying' AND (verification_until IS NULL OR verification_until <= SYSUTCDATETIME())))`);
  return result.rowsAffected[0] === 1;
}

async function markFileReady(data, transaction) {
  const request = transaction ? new sql.Request(transaction) : await createRequest();
  request.input("fileId", sql.Int, data.fileId);
  request.input("userId", sql.Int, data.userId);
  request.input("purpose", sql.VarChar(20), data.purpose);
  request.input("storageKey", sql.NVarChar(512), data.storageKey);
  request.input("mimeType", sql.VarChar(100), data.mimeType);
  request.input("sizeBytes", sql.BigInt, data.sizeBytes);
  request.input("width", sql.Int, data.width);
  request.input("height", sql.Int, data.height);
  request.input("token", sql.UniqueIdentifier, data.verificationToken ?? null);
  const result = await request.query(`
    UPDATE dbo.files
    SET storage_key = @storageKey, mime_type = @mimeType, size_bytes = @sizeBytes,
      width = @width, height = @height, status = 'ready', verification_token=NULL, verification_until=NULL
    OUTPUT INSERTED.${COLUMNS.split(", ").join(", INSERTED.")}
    WHERE file_id = @fileId AND user_id = @userId AND purpose = @purpose
      AND status = 'verifying' AND verification_token=@token AND deleted_at IS NULL`);
  return result.recordset[0] || null;
}

async function markFileFailed({ fileId, userId, purpose, verificationToken }, transaction) {
  const request = transaction ? new sql.Request(transaction) : await createRequest();
  request.input("fileId", sql.Int, fileId);
  request.input("userId", sql.Int, userId);
  request.input("purpose", sql.VarChar(20), purpose);
  request.input("token", sql.UniqueIdentifier, verificationToken ?? null);
  const result = await request.query(`
    UPDATE dbo.files SET status = 'failed', verification_token=NULL, verification_until=NULL
    WHERE file_id = @fileId AND user_id = @userId AND purpose = @purpose
      AND status = 'verifying' AND verification_token=@token AND deleted_at IS NULL`);
  return result.rowsAffected[0] === 1;
}

async function transitionFile({ fileId, userId, purpose, from, to, verificationToken }, transaction) {
  const request = transaction ? new sql.Request(transaction) : await createRequest();
  request.input("fileId", sql.Int, fileId).input("userId", sql.Int, userId)
    .input("purpose", sql.VarChar(20), purpose).input("from", sql.VarChar(20), from).input("to", sql.VarChar(20), to);
  request.input("token", sql.UniqueIdentifier, verificationToken ?? null);
  const result = await request.query(`UPDATE dbo.files SET status=@to, verification_token=NULL, verification_until=NULL WHERE file_id=@fileId AND user_id=@userId
    AND purpose=@purpose AND status=@from AND deleted_at IS NULL
    AND (@from<>'verifying' OR verification_token=@token)`);
  return result.rowsAffected[0] === 1;
}

module.exports = { insertFileMetadata, findOwnedFile, markFileReady, markFileFailed, transitionFile, claimFileVerification };
