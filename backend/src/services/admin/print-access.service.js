// Tra file đúng phiên bản đã mua, đối chiếu metadata và đọc R2; SP7 dùng thành phẩm gắn với dòng đơn.
const database = require("../../config/database");
const storage = require("../uploads/r2-storage.service");
const fileModel = require("../../models/uploads/file.model");
const { AppError } = require("../../utils/app-error");

function requireOrderId(params) {
  const orderId = Number(params?.orderId);
  if (!Number.isSafeInteger(orderId) || orderId < 1) throw new AppError(400, "ORDER_ID_INVALID", "Mã đơn hàng không hợp lệ.");
  return orderId;
}

// SP7 lấy file QR ở dòng đơn; SP8 lấy từng component theo phiên bản đã mua, không lấy bản mới nhất.
async function listOrderPrintFiles(command) {
  const orderId = requireOrderId(command?.params);
  const request = (await database.getPool()).request().input("orderId", database.sql.Int, orderId);
  const result = await request.query(`
    SELECT i.order_item_id, CAST(NULL AS TINYINT) AS component_no,
      CASE WHEN i.product_id=7 THEN i.print_file_id WHEN i.product_id=8 THEN NULL ELSE v.print_file_id END AS file_id,
      CASE WHEN f.status IS NOT NULL THEN f.status
        WHEN i.product_id=7 THEN COALESCE(i.print_file_status,'pending') ELSE 'pending' END AS status,
      f.mime_type, f.size_bytes
    FROM dbo.orders o
    JOIN dbo.order_items i ON i.order_id=o.order_id
    LEFT JOIN dbo.design_versions v ON v.design_id=i.design_id AND v.version_id=i.version_id
    LEFT JOIN dbo.files f ON f.file_id=CASE WHEN i.product_id=7 THEN i.print_file_id WHEN i.product_id=8 THEN NULL ELSE v.print_file_id END
      AND f.user_id=o.user_id AND f.purpose='print' AND f.deleted_at IS NULL
    WHERE o.order_id=@orderId AND o.payment_status='paid' AND o.order_status<>'cancelled' AND i.product_id<>8
    UNION ALL
    SELECT i.order_item_id, c.component_no, v.print_file_id, COALESCE(f.status,'pending'), f.mime_type, f.size_bytes
    FROM dbo.orders o
    JOIN dbo.order_items i ON i.order_id=o.order_id
    JOIN dbo.order_item_components c ON c.order_item_id=i.order_item_id
    JOIN dbo.design_versions v ON v.design_id=c.design_id AND v.version_id=c.version_id
    LEFT JOIN dbo.files f ON f.file_id=v.print_file_id AND f.user_id=o.user_id
      AND f.purpose='print' AND f.deleted_at IS NULL
    WHERE o.order_id=@orderId AND o.payment_status='paid' AND o.order_status<>'cancelled'
    ORDER BY order_item_id, component_no;
  `);
  return { files: result.recordset.map((file) => ({
    order_item_id: file.order_item_id,
    component_no: file.component_no,
    file_id: file.file_id,
    status: file.status,
    mime_type: file.mime_type,
    size_bytes: file.size_bytes === null ? null : Number(file.size_bytes),
  })) };
}

async function readOrderPrintFile(command) {
  const orderId = requireOrderId(command?.params);
  const fileId = Number(command?.params?.fileId);
  if (!Number.isSafeInteger(fileId) || fileId < 1) throw new AppError(400, "FILE_ID_INVALID", "Mã file không hợp lệ.");
  const request = (await database.getPool()).request()
    .input("orderId", database.sql.Int, orderId).input("fileId", database.sql.Int, fileId);
  const result = await request.query(`
    SELECT TOP (1) f.file_id, o.user_id, f.storage_key, f.mime_type, f.size_bytes, f.status
    FROM dbo.orders o
    JOIN dbo.order_items i ON i.order_id=o.order_id
    LEFT JOIN dbo.design_versions v ON v.design_id=i.design_id AND v.version_id=i.version_id
    JOIN dbo.files f ON f.file_id=@fileId AND f.user_id=o.user_id AND f.purpose='print'
      AND f.status IN ('ready','unavailable') AND f.deleted_at IS NULL
    WHERE o.order_id=@orderId AND o.payment_status='paid' AND o.order_status<>'cancelled'
      AND ((i.product_id=7 AND i.print_file_id=@fileId) OR (i.product_id NOT IN (7,8) AND v.print_file_id=@fileId))
    UNION ALL
    SELECT TOP (1) f.file_id, o.user_id, f.storage_key, f.mime_type, f.size_bytes, f.status
    FROM dbo.orders o
    JOIN dbo.order_items i ON i.order_id=o.order_id
    JOIN dbo.order_item_components c ON c.order_item_id=i.order_item_id
    JOIN dbo.design_versions v ON v.design_id=c.design_id AND v.version_id=c.version_id
    JOIN dbo.files f ON f.file_id=@fileId AND f.user_id=o.user_id AND f.purpose='print'
      AND f.status IN ('ready','unavailable') AND f.deleted_at IS NULL AND v.print_file_id=f.file_id
    WHERE o.order_id=@orderId AND o.payment_status='paid' AND o.order_status<>'cancelled';
  `);
  const file = result.recordset[0];
  if (!file) throw new AppError(404, "ORDER_PRINT_NOT_FOUND", "Không tìm thấy file in sẵn sàng của đơn hàng.");
  let image;
  try {
    image = await storage.readObjectStream({ storageKey: file.storage_key, maxBytes: 20_971_520 });
    if (image.contentLength !== Number(file.size_bytes)) {
      image.body.destroy?.();
      throw new AppError(422, "ORDER_PRINT_METADATA_INVALID", "Kích thước file in không khớp metadata.");
    }
  // Chỉ đánh dấu unavailable khi kho xác nhận object hỏng/mất; lỗi mạng tạm thời không đổi metadata.
  } catch (error) {
    if (storage.isConfirmedObjectFailure(error)) await fileModel.transitionFile({ fileId, userId: file.user_id, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
    if (error instanceof AppError) throw error;
    throw new AppError(503, "FILE_UNAVAILABLE", "File in hiện không truy cập được.");
  }
  if (file.status === "unavailable") await fileModel.transitionFile({ fileId: file.file_id, userId: file.user_id, purpose: "print", from: "unavailable", to: "ready" });
  return { ...image, mimeType: file.mime_type };
}

async function readApprovedPrint(command) {
  const orderId = requireOrderId(command?.params);
  const request = (await database.getPool()).request().input("orderId", database.sql.Int, orderId);
  const result = await request.query(`
    SELECT TOP (1) f.file_id, o.user_id, f.storage_key, f.mime_type, f.size_bytes, f.status FROM dbo.orders o
    JOIN dbo.order_items i ON i.order_id=o.order_id
    JOIN dbo.design_versions v ON v.design_id=i.design_id AND v.version_id=i.version_id
    JOIN dbo.files f ON f.file_id=CASE WHEN i.product_id=7 THEN i.print_file_id ELSE v.print_file_id END AND f.user_id=o.user_id
    WHERE o.order_id=@orderId AND o.payment_status='paid' AND o.order_status<>'cancelled'
      AND f.purpose='print' AND f.status IN ('ready','unavailable') AND f.deleted_at IS NULL
    UNION ALL
    SELECT TOP (1) f.file_id, o.user_id, f.storage_key, f.mime_type, f.size_bytes, f.status FROM dbo.orders o
    JOIN dbo.order_items i ON i.order_id=o.order_id
    JOIN dbo.order_item_components c ON c.order_item_id=i.order_item_id
    JOIN dbo.design_versions v ON v.design_id=c.design_id AND v.version_id=c.version_id
    JOIN dbo.files f ON f.file_id=v.print_file_id AND f.user_id=o.user_id
    WHERE o.order_id=@orderId AND o.payment_status='paid' AND o.order_status<>'cancelled'
      AND f.purpose='print' AND f.status IN ('ready','unavailable') AND f.deleted_at IS NULL`);
  const file = result.recordset[0];
  if (!file) throw new AppError(404, "ORDER_PRINT_NOT_FOUND", "Không tìm thấy file in sẵn sàng của đơn hàng.");
  let image;
  try {
    image = await storage.readObjectStream({ storageKey: file.storage_key, maxBytes: 20_971_520 });
  } catch (error) {
    if (storage.isConfirmedObjectFailure(error)) await fileModel.transitionFile({ fileId: file.file_id, userId: file.user_id, purpose: "print", from: "ready", to: "unavailable" }).catch(() => {});
    throw new AppError(503, "FILE_UNAVAILABLE", "File in hiện không truy cập được.");
  }
  if (image.contentLength !== Number(file.size_bytes)) { image.body.destroy?.(); throw new AppError(422, "ORDER_PRINT_METADATA_INVALID", "Kích thước file in không khớp metadata."); }
  if (file.status === "unavailable") await fileModel.transitionFile({ fileId: file.file_id, userId: file.user_id, purpose: "print", from: "unavailable", to: "ready" });
  return { ...image, mimeType: file.mime_type };
}
module.exports = { listOrderPrintFiles, readOrderPrintFile, readApprovedPrint };
