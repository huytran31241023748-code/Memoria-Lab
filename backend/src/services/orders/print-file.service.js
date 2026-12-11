const { randomUUID } = require("node:crypto");
const database = require("../../config/database");
const storage = require("../uploads/r2-storage.service");
const fileModel = require("../../models/uploads/file.model");
const { readConfig } = require("../../config/env");
const { composeQrPrint } = require("../designs/qr-print.service");
const { imageSize } = require("image-size");
const { AppError } = require("../../utils/app-error");

async function getOrderItemPrint(command) {
  const userId = command?.user?.id;
  const orderId = Number(command?.params?.orderId);
  const itemId = Number(command?.params?.orderItemId);
  if (!Number.isSafeInteger(userId) || userId < 1) throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập.");
  if (![orderId, itemId].every((id) => Number.isSafeInteger(id) && id > 0)) throw new AppError(400, "ORDER_ITEM_INVALID", "Dòng đơn không hợp lệ.");
  const pool = await database.getPool();
  const transaction = new database.sql.Transaction(pool);
  await transaction.begin();
  let claimed;
  try {
    const request = new database.sql.Request(transaction);
    request.input("orderId", database.sql.Int, orderId).input("itemId", database.sql.Int, itemId).input("userId", database.sql.Int, userId);
    const result = await request.query(`
      SELECT i.print_file_id, i.print_file_status, i.memory_id, o.user_id, v.canvas_config_json,
        f.file_id AS source_file_id, f.storage_key AS source_key, m.public_code
      FROM dbo.order_items i WITH (UPDLOCK, HOLDLOCK)
      JOIN dbo.orders o ON o.order_id=i.order_id
      JOIN dbo.design_versions v ON v.design_id=i.design_id AND v.version_id=i.version_id
      JOIN dbo.files f ON f.file_id=v.print_file_id AND f.user_id=o.user_id AND f.status='ready' AND f.deleted_at IS NULL
      JOIN dbo.memories m ON m.memory_id=i.memory_id AND m.design_id=i.design_id
      WHERE i.order_item_id=@itemId AND i.order_id=@orderId AND o.user_id=@userId
        AND o.payment_status='paid' AND o.order_status<>'cancelled' AND i.product_id=7`);
    claimed = result.recordset[0];
    if (!claimed) throw new AppError(404, "ORDER_PRINT_NOT_FOUND", "Không tìm thấy file in của dòng đơn.");
    if (claimed.print_file_id) {
      await transaction.commit();
      const fileRequest = pool.request().input("fileId", database.sql.Int, claimed.print_file_id).input("userId", database.sql.Int, userId);
      const file = (await fileRequest.query("SELECT file_id,storage_key,size_bytes,mime_type FROM dbo.files WHERE file_id=@fileId AND user_id=@userId AND purpose='print' AND status='ready' AND deleted_at IS NULL")).recordset[0];
      if (!file) {
        await pool.request().input("itemId", database.sql.Int, itemId).input("fileId", database.sql.Int, claimed.print_file_id)
          .query("UPDATE dbo.order_items SET print_file_id=NULL,print_file_status='failed' WHERE order_item_id=@itemId AND print_file_id=@fileId");
        throw new AppError(409, "ORDER_PRINT_PROCESSING", "File thành phẩm đang được xử lý.");
      }
      try {
        const stream = await storage.readObjectStream({ storageKey: file.storage_key, maxBytes: 20_971_520 });
        if (stream.contentLength !== Number(file.size_bytes)) {
          stream.body.destroy?.();
          throw new AppError(422, "ORDER_PRINT_METADATA_INVALID", "Kích thước file thành phẩm không khớp metadata.");
        }
        return { ...stream, mimeType: file.mime_type };
      } catch (error) {
        await fileModel.transitionFile({ fileId: file.file_id, userId, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
        await pool.request().input("itemId", database.sql.Int, itemId).input("fileId", database.sql.Int, file.file_id)
          .query("UPDATE dbo.order_items SET print_file_id=NULL,print_file_status='failed' WHERE order_item_id=@itemId AND print_file_id=@fileId").catch(() => {});
        if (error instanceof AppError) throw error;
        throw new AppError(503, "FILE_UNAVAILABLE", "File thành phẩm hiện không truy cập được.");
      }
    }
    if (claimed.print_file_status === "processing") throw new AppError(409, "ORDER_PRINT_PROCESSING", "File thành phẩm đang được xử lý.");
    const update = new database.sql.Request(transaction).input("itemId", database.sql.Int, itemId);
    await update.query("UPDATE dbo.order_items SET print_file_status='processing' WHERE order_item_id=@itemId");
    await transaction.commit();
  } catch (error) {
    await transaction.rollback().catch(() => {});
    throw error;
  }
  let outputKey;
  let generatedFileId;
  try {
    const source = await storage.readObject({ storageKey: claimed.source_key, maxBytes: 20_971_520 });
    const canvas = JSON.parse(claimed.canvas_config_json);
    const output = composeQrPrint({ pngBuffer: source, publicCode: claimed.public_code, zone: canvas.qr_zone });
    const dimensions = imageSize(output);
    outputKey = `print/order-items/${itemId}/${randomUUID()}.png`;
    await storage.writeObject({ storageKey: outputKey, body: output, contentType: "image/png" });
    const save = pool.request();
    save.input("itemId", database.sql.Int, itemId).input("userId", database.sql.Int, userId)
      .input("storageKey", database.sql.NVarChar(512), outputKey).input("size", database.sql.BigInt, output.length);
    const saved = await save.input("width", database.sql.Int, dimensions.width).input("height", database.sql.Int, dimensions.height).query(`
      BEGIN TRANSACTION;
      INSERT INTO dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
      OUTPUT INSERTED.file_id VALUES(@userId,'print',@storageKey,'image/png',@size,@width,@height,'ready');
      UPDATE dbo.order_items SET print_file_id=SCOPE_IDENTITY(),print_file_status='ready' WHERE order_item_id=@itemId;
      COMMIT TRANSACTION;`);
    const fileId = saved.recordset[0].file_id;
    generatedFileId = fileId;
    const stream = await storage.readObjectStream({ storageKey: outputKey, maxBytes: 20_971_520 });
    return { ...stream, mimeType: "image/png", fileId };
  } catch (error) {
    if (!generatedFileId && claimed.source_file_id) {
      await fileModel.transitionFile({ fileId: claimed.source_file_id, userId, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
    }
    if (generatedFileId) {
      await fileModel.transitionFile({ fileId: generatedFileId, userId, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
    }
    const fail = pool.request().input("itemId", database.sql.Int, itemId);
    await fail.query("UPDATE dbo.order_items SET print_file_id=NULL,print_file_status='failed' WHERE order_item_id=@itemId").catch(() => {});
    if (outputKey && !generatedFileId) await storage.deleteObject({ storageKey: outputKey }).catch(() => {});
    if (error instanceof AppError) throw error;
    throw new AppError(503, "ORDER_PRINT_UNAVAILABLE", "ChÆ°a thá»ƒ táº¡o file in lÃºc nÃ y. HÃ£y thá»­ láº¡i sau.");
  }
}

function createOrderPrintDispatcher({ db = database, processItem = getOrderItemPrint } = {}) {
  let running;
  let timer;
  async function drainPendingOrderPrints() {
    if (running) return running;
    running = (async () => {
      const pool = await db.getPool();
      const result = await pool.request().query(`
        SELECT TOP (10) oi.order_id, oi.order_item_id, o.user_id
        FROM dbo.order_items AS oi
        JOIN dbo.orders AS o ON o.order_id = oi.order_id
        WHERE oi.product_id = 7 AND oi.print_file_id IS NULL AND oi.print_file_status = 'pending'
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
