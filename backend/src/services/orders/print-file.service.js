// Tạo và đọc PNG có QR của SP7 theo dòng đơn đã thanh toán; khóa lượt xử lý để tránh tạo trùng.
const { randomUUID } = require("node:crypto");
const database = require("../../config/database");
const storage = require("../uploads/r2-storage.service");
const fileModel = require("../../models/uploads/file.model");
const { readConfig } = require("../../config/env");
const { composeQrPrint } = require("../designs/qr-print.service");
const { imageSize } = require("image-size");
const { AppError } = require("../../utils/app-error");

const MAX_PRINT_ATTEMPTS = 5;
const PRINT_LEASE_MINUTES = 5;

async function getOrderItemPrint(command, { db = database, fileStorage = storage } = {}) {
  const userId = command?.user?.id;
  const orderId = Number(command?.params?.orderId);
  const itemId = Number(command?.params?.orderItemId);
  if (!Number.isSafeInteger(userId) || userId < 1) throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập.");
  if (![orderId, itemId].every((id) => Number.isSafeInteger(id) && id > 0)) throw new AppError(400, "ORDER_ITEM_INVALID", "Dòng đơn không hợp lệ.");
  const pool = await db.getPool();
  const transaction = new db.sql.Transaction(pool);
  await transaction.begin();
  let claimed;
  let claimToken;
  try {
    const request = new db.sql.Request(transaction);
    request.input("orderId", db.sql.Int, orderId).input("itemId", db.sql.Int, itemId).input("userId", db.sql.Int, userId);
    const result = await request.query(`
      SELECT i.print_file_id, i.print_file_status, i.print_file_claimed_at, i.print_file_attempts,
        i.memory_id, o.user_id, v.canvas_config_json,
        f.file_id AS source_file_id, f.storage_key AS source_key, m.public_code
      FROM dbo.order_items i WITH (UPDLOCK, HOLDLOCK)
      JOIN dbo.orders o ON o.order_id=i.order_id
      LEFT JOIN dbo.design_versions v ON v.design_id=i.design_id AND v.version_id=i.version_id
      LEFT JOIN dbo.files f ON f.file_id=v.print_file_id AND f.user_id=o.user_id AND f.purpose='print' AND f.status='ready' AND f.deleted_at IS NULL
      LEFT JOIN dbo.memories m ON m.memory_id=i.memory_id AND m.design_id=i.design_id
      WHERE i.order_item_id=@itemId AND i.order_id=@orderId AND o.user_id=@userId
        AND o.payment_status='paid' AND o.order_status<>'cancelled' AND i.product_id=7`);
    claimed = result.recordset[0];
    if (!claimed) throw new AppError(404, "ORDER_PRINT_NOT_FOUND", "Không tìm thấy file in của dòng đơn.");

    // Ưu tiên đọc thành phẩm đã tạo; không cần PNG nguồn nếu file của dòng đơn vẫn hợp lệ.
    if (claimed.print_file_id) {
      await transaction.commit();
      const fileRequest = pool.request().input("fileId", db.sql.Int, claimed.print_file_id).input("userId", db.sql.Int, userId);
      const file = (await fileRequest.query("SELECT file_id,storage_key,size_bytes,mime_type,status FROM dbo.files WHERE file_id=@fileId AND user_id=@userId AND purpose='print' AND status IN ('ready','unavailable') AND deleted_at IS NULL")).recordset[0];
      if (!file) {
        await pool.request().input("itemId", db.sql.Int, itemId).input("fileId", db.sql.Int, claimed.print_file_id)
          .query("UPDATE dbo.order_items SET print_file_id=NULL,print_file_status='failed' WHERE order_item_id=@itemId AND print_file_id=@fileId");
        throw new AppError(409, "ORDER_PRINT_PROCESSING", "File thành phẩm đang được xử lý.");
      }
      try {
        const stream = await fileStorage.readObjectStream({ storageKey: file.storage_key, maxBytes: 20_971_520 });
        if (stream.contentLength !== Number(file.size_bytes)) {
          stream.body.destroy?.();
          throw new AppError(422, "ORDER_PRINT_METADATA_INVALID", "Kích thước file thành phẩm không khớp metadata.");
        }
        if (file.status === "unavailable") {
          await fileModel.transitionFile({ fileId: file.file_id, userId, purpose: "print", from: "unavailable", to: "ready" });
        }
        return { ...stream, mimeType: file.mime_type };
      } catch (error) {
        if (!fileStorage.isConfirmedObjectFailure(error)) throw new AppError(503, "FILE_UNAVAILABLE", "Kho file tạm thời không truy cập được.");
        await fileModel.transitionFile({ fileId: file.file_id, userId, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
        await pool.request().input("itemId", db.sql.Int, itemId).input("fileId", db.sql.Int, file.file_id)
          .query("UPDATE dbo.order_items SET print_file_id=NULL,print_file_status='failed' WHERE order_item_id=@itemId AND print_file_id=@fileId").catch(() => {});
        if (error instanceof AppError) throw error;
        throw new AppError(503, "FILE_UNAVAILABLE", "File thành phẩm hiện không truy cập được.");
      }
    }

    // Lease hết hạn cho phép nhận lại việc dựng PNG bị bỏ dở; claimToken ngăn worker cũ ghi đè kết quả lượt mới.
    const leaseExpired = claimed.print_file_status === "processing"
      && (!claimed.print_file_claimed_at || Date.now() - new Date(claimed.print_file_claimed_at).getTime() > PRINT_LEASE_MINUTES * 60000);

    if (claimed.print_file_status === "processing" && !leaseExpired) {
      throw new AppError(409, "ORDER_PRINT_PROCESSING", "File thành phẩm đang được xử lý.");
    }

    if (claimed.print_file_attempts >= MAX_PRINT_ATTEMPTS) {
      await new db.sql.Request(transaction).input("itemId", db.sql.Int, itemId)
        .query("UPDATE dbo.order_items SET print_file_status='failed',print_file_claim_token=NULL,print_file_claimed_at=NULL WHERE order_item_id=@itemId");
      await transaction.commit();
      throw new AppError(422, "ORDER_PRINT_RETRY_EXHAUSTED", "Đã thử tạo file in quá số lần cho phép.");
    }

    if (!claimed.source_key || !claimed.public_code) {
      throw new AppError(409, "ORDER_PRINT_SOURCE_UNAVAILABLE", "File in nguồn hoặc mã QR của dòng đơn chưa sẵn sàng.");
    }

    // Gắn mã riêng cho lượt xử lý để SQL nhận biết đúng tiến trình đang giữ quyền cập nhật dòng đơn.
    claimToken = randomUUID();
    const update = new db.sql.Request(transaction)
      .input("itemId", db.sql.Int, itemId)
      .input("claimToken", db.sql.UniqueIdentifier, claimToken);
    await update.query(`
      UPDATE dbo.order_items
      SET print_file_status='processing', print_file_claimed_at=SYSUTCDATETIME(),
          print_file_claim_token=@claimToken, print_file_attempts=print_file_attempts+1
      WHERE order_item_id=@itemId`);
    await transaction.commit();
  } catch (error) {
    await transaction.rollback().catch(() => {});
    throw error;
  }

  let outputKey;
  let generatedFileId;
  let stage = "read_source";
  try {
    const source = await fileStorage.readObject({ storageKey: claimed.source_key, maxBytes: 20_971_520 });
    stage = "compose";
    const canvas = JSON.parse(claimed.canvas_config_json);
    const output = composeQrPrint({ pngBuffer: source, publicCode: claimed.public_code, zone: canvas.qr_zone });
    const dimensions = imageSize(output);

    stage = "write_output";
    outputKey = `print/order-items/${itemId}/${randomUUID()}.png`;
    await fileStorage.writeObject({ storageKey: outputKey, body: output, contentType: "image/png" });

    stage = "save_metadata";
    // Sau khi ghi PNG vào kho tệp, lưu thông tin tệp và gắn với dòng đơn nếu mã nhận việc còn hiệu lực.
    const save = pool.request();
    save.input("itemId", db.sql.Int, itemId).input("userId", db.sql.Int, userId)
      .input("claimToken", db.sql.UniqueIdentifier, claimToken)
      .input("storageKey", db.sql.NVarChar(512), outputKey).input("size", db.sql.BigInt, output.length)
      .input("width", db.sql.Int, dimensions.width).input("height", db.sql.Int, dimensions.height);
    // Chỉ gắn file thành phẩm khi claimToken còn khớp; mất quyền xử lý thì rollback metadata mới.
    const saved = await save.query(`
      SET XACT_ABORT ON;
      BEGIN TRANSACTION;
      INSERT INTO dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
      OUTPUT INSERTED.file_id VALUES(@userId,'print',@storageKey,'image/png',@size,@width,@height,'ready');
      UPDATE dbo.order_items SET print_file_id=SCOPE_IDENTITY(),print_file_status='ready',print_file_claimed_at=NULL,print_file_claim_token=NULL
        WHERE order_item_id=@itemId AND print_file_claim_token=@claimToken;
      IF @@ROWCOUNT=0
      BEGIN
        ROLLBACK TRANSACTION;
        THROW 55001, N'Print claim was reassigned before this attempt finished.', 1;
      END
      COMMIT TRANSACTION;`);
    const fileId = saved.recordset[0].file_id;
    generatedFileId = fileId;

    stage = "read_output";
    const stream = await fileStorage.readObjectStream({ storageKey: outputKey, maxBytes: 20_971_520 });
    return { ...stream, mimeType: "image/png", fileId };
  } catch (error) {
    const lostClaim = error?.number === 55001 || /reassigned/.test(error?.message || "");

    // Nếu lượt khác đã nhận việc, dọn PNG của lượt hiện tại để tránh để lại tệp mồ côi.
    if (lostClaim) {
      if (outputKey) await fileStorage.deleteObject({ storageKey: outputKey }).catch(() => {});
      throw new AppError(409, "ORDER_PRINT_PROCESSING", "File thành phẩm đang được xử lý bởi một lượt khác.");
    }

    if (stage === "read_source") {
      const confirmedBroken = error instanceof AppError && error.code === "UPLOAD_NOT_FOUND_AT_STORAGE";
      if (confirmedBroken) {
        await fileModel.transitionFile({ fileId: claimed.source_file_id, userId, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
      }
    } else if (stage === "read_output" && generatedFileId && fileStorage.isConfirmedObjectFailure(error)) {
      await fileModel.transitionFile({ fileId: generatedFileId, userId, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
    }

    if (outputKey && stage === "write_output") await fileStorage.deleteObject({ storageKey: outputKey }).catch(() => {});
    // Lỗi kho tạm thời được thử lại trong giới hạn; lỗi dữ liệu/ghép QR xác định không được lặp vô hạn.
    const retryable = !fileStorage.isConfirmedObjectFailure(error) && (stage !== "compose" || !(error instanceof AppError));
    await pool.request().input("itemId", db.sql.Int, itemId)
      .input("claimToken", db.sql.UniqueIdentifier, claimToken)
      .input("retryable", db.sql.Bit, retryable)
      .query(`UPDATE dbo.order_items SET print_file_status=CASE WHEN @retryable=1 AND print_file_attempts < ${MAX_PRINT_ATTEMPTS} THEN 'pending' ELSE 'failed' END,
        print_file_claim_token=NULL,print_file_claimed_at=NULL
        WHERE order_item_id=@itemId AND print_file_claim_token=@claimToken AND print_file_id IS NULL`).catch(() => {});

    if (error instanceof AppError) throw error;
    throw new AppError(503, "ORDER_PRINT_UNAVAILABLE", "Chưa thể tạo file in lúc này. Hãy thử lại sau.");
  }
}

function createOrderPrintDispatcher({ db = database, processItem = getOrderItemPrint } = {}) {
  let running;
  let timer;
  // Mỗi tiến trình chỉ chạy một lượt quét. Đánh dấu các dòng hết số lần thử trước khi lấy lô còn chờ hoặc quá hạn giữ quyền xử lý.
  async function drainPendingOrderPrints() {
    if (running) return running;
    running = (async () => {
      const pool = await db.getPool();
      await pool.request().query(`
        UPDATE oi SET print_file_status='failed', print_file_claimed_at=NULL, print_file_claim_token=NULL
        FROM dbo.order_items oi JOIN dbo.orders o ON o.order_id=oi.order_id
        WHERE oi.product_id=7 AND oi.print_file_id IS NULL AND oi.print_file_attempts >= ${MAX_PRINT_ATTEMPTS}
          AND o.payment_status='paid' AND o.order_status<>'cancelled'
          AND (oi.print_file_status='pending' OR (oi.print_file_status='processing' AND
            (oi.print_file_claimed_at IS NULL OR oi.print_file_claimed_at <= DATEADD(MINUTE, -${PRINT_LEASE_MINUTES}, SYSUTCDATETIME()))));`);
      const result = await pool.request().query(`
        SELECT TOP (10) oi.order_id, oi.order_item_id, o.user_id
        FROM dbo.order_items AS oi
        JOIN dbo.orders AS o ON o.order_id = oi.order_id
        WHERE oi.product_id = 7 AND oi.print_file_id IS NULL AND oi.print_file_attempts < ${MAX_PRINT_ATTEMPTS}
          AND (
            oi.print_file_status = 'pending'
            OR (oi.print_file_status = 'processing' AND (oi.print_file_claimed_at IS NULL OR oi.print_file_claimed_at <= DATEADD(MINUTE, -${PRINT_LEASE_MINUTES}, SYSUTCDATETIME())))
          )
          AND o.payment_status = 'paid' AND o.order_status <> 'cancelled'
        ORDER BY o.updated_at, oi.order_item_id;
      `);
      for (const item of result.recordset) {
        try {
          const file = await processItem({
            user: { id: item.user_id },
            params: { orderId: String(item.order_id), orderItemId: String(item.order_item_id) },
          });
          file.body?.destroy?.();
        } catch (error) {
          console.warn(`ORDER_PRINT_PREPARATION_FAILED ${item.order_item_id}: ${error.code || "FILE_ERROR"}`);
        }
      }
    })().finally(() => { running = undefined; });
    return running;
  }
  // Chỉ bật bộ quét khi kho tệp đã cấu hình. Hàm dừng hủy lịch quét tiếp theo khi tiến trình đóng.
  function start() {
    if (timer || !readConfig().storage.configured) return () => {};
    const wake = () => drainPendingOrderPrints().catch(() => console.error("ORDER_PRINT_QUEUE_UNAVAILABLE"));
    wake();
    timer = setInterval(wake, 30000);
    timer.unref();
    return stop;
  }
  function stop() {
    if (timer) clearInterval(timer);
    timer = undefined;
  }
  return { drainPendingOrderPrints, start, stop };
}

const orderPrintDispatcher = createOrderPrintDispatcher();
module.exports = { getOrderItemPrint, createOrderPrintDispatcher, ...orderPrintDispatcher };