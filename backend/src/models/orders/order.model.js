const db = require("../payments/db-session.model");
// Quyên: truy vấn tham số hóa trên orders và email_outbox (thư xác nhận đơn). Không nhận req/res.

const sql = db.sql;

const ORDER_COLUMNS = `o.order_id, o.order_code, o.user_id, o.order_status, o.payment_method, o.payment_status,
  o.payment_status_updated_at, o.payment_due_at, o.recipient_name, o.recipient_phone, o.province_code, o.province,
  o.district, o.ward, o.ward_code, o.address_detail, o.delivery_note, o.customer_note, o.subtotal, o.voucher_id, o.voucher_code,
  o.voucher_type_snapshot, o.voucher_value_snapshot, o.discount_total, o.shipping_zone, o.rate_version,
  o.shipping_fee, o.grand_total, o.cancel_reason, o.created_at, o.updated_at`;

// Ghi đơn với mã tạm; mã chính thức được gán ngay sau khi có order_id (setOrderCode), cùng transaction.
async function insertOrder(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderCode", sql.VarChar(64), data.temporaryCode);
  request.input("userId", sql.Int, data.userId);
  request.input("orderStatus", sql.VarChar(32), data.orderStatus);
  request.input("paymentMethod", sql.VarChar(10), data.paymentMethod);
  request.input("paymentDueAt", sql.DateTime2, data.paymentDueAt);
  request.input("recipientName", sql.NVarChar(200), data.recipientName);
  request.input("recipientPhone", sql.VarChar(10), data.recipientPhone);
  request.input("provinceCode", sql.VarChar(10), data.provinceCode);
  request.input("province", sql.NVarChar(200), data.province);
  request.input("district", sql.NVarChar(200), data.district);
  request.input("ward", sql.NVarChar(200), data.ward);
  request.input("wardCode", sql.VarChar(10), data.wardCode ?? null);
  request.input("addressDetail", sql.NVarChar(510), data.addressDetail);
  request.input("deliveryNote", sql.NVarChar(255), data.deliveryNote);
  request.input("customerNote", sql.NVarChar(500), data.customerNote);
  request.input("subtotal", sql.Decimal(19, 0), data.subtotal);
  request.input("voucherId", sql.Int, data.voucherId);
  request.input("voucherCode", sql.VarChar(64), data.voucherCode);
  request.input("voucherType", sql.VarChar(16), data.voucherType);
  request.input("voucherValue", sql.Decimal(19, 2), data.voucherValue);
  request.input("discountTotal", sql.Decimal(19, 0), data.discountTotal);
  request.input("shippingZone", sql.VarChar(10), data.shippingZone);
  request.input("rateVersion", sql.VarChar(20), data.rateVersion);
  request.input("shippingFee", sql.Decimal(19, 0), data.shippingFee);
  request.input("grandTotal", sql.Decimal(19, 0), data.grandTotal);
  const result = await request.query(`
    INSERT INTO orders (order_code, user_id, order_status, payment_method, payment_status, payment_due_at,
      recipient_name, recipient_phone, province_code, province, district, ward, ward_code, address_detail, delivery_note,
      customer_note, subtotal, voucher_id, voucher_code, voucher_type_snapshot, voucher_value_snapshot,
      discount_total, shipping_zone, rate_version, shipping_fee, grand_total, created_at, updated_at)
    OUTPUT INSERTED.order_id, INSERTED.created_at
    VALUES (@orderCode, @userId, @orderStatus, @paymentMethod, 'unpaid', @paymentDueAt,
      @recipientName, @recipientPhone, @provinceCode, @province, @district, @ward, @wardCode, @addressDetail, @deliveryNote,
      @customerNote, @subtotal, @voucherId, @voucherCode, @voucherType, @voucherValue,
      @discountTotal, @shippingZone, @rateVersion, @shippingFee, @grandTotal, SYSUTCDATETIME(), SYSUTCDATETIME())`);
  return result.recordset[0];
}

async function setOrderCode({ orderId, orderCode }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  request.input("orderCode", sql.VarChar(64), orderCode);
  await request.query(`UPDATE orders SET order_code = @orderCode WHERE order_id = @orderId`);
}

// Danh sách đơn của một khách, mới nhất trước, kèm số dòng và tên sản phẩm đầu tiên.
async function findOwnedOrders({ userId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  const result = await request.query(`
    SELECT o.order_id, o.order_code, o.order_status, o.payment_method, o.payment_status, o.payment_due_at, o.grand_total,
           o.cancel_reason, o.created_at, o.updated_at, items.item_count, items.total_quantity, first_item.product_name_snapshot
    FROM orders o
    OUTER APPLY (SELECT COUNT(*) AS item_count, SUM(quantity) AS total_quantity FROM order_items i WHERE i.order_id = o.order_id) items
    OUTER APPLY (SELECT TOP (1) product_name_snapshot FROM order_items i WHERE i.order_id = o.order_id ORDER BY i.order_item_id) first_item
    WHERE o.user_id = @userId
    ORDER BY o.created_at DESC, o.order_id DESC`);
  return result.recordset;
}

async function findOrderById({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  const result = await request.query(`SELECT ${ORDER_COLUMNS} FROM orders o WHERE o.order_id = @orderId`);
  return result.recordset[0] || null;
}

// Chuyển trạng thái xử lý của đơn có điều kiện (chỉ khi đang ở fromStatus), trả true nếu đã chuyển.
// Gọi lặp (callback VNPay đến hai lần) sẽ không chuyển thêm lần nữa.
async function updateOrderStatus({ orderId, fromStatus, toStatus }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  request.input("fromStatus", sql.VarChar(32), fromStatus);
  request.input("toStatus", sql.VarChar(32), toStatus);
  const result = await request.query(`
    UPDATE orders SET order_status = @toStatus, updated_at = SYSUTCDATETIME()
    WHERE order_id = @orderId AND order_status = @fromStatus`);
  return result.rowsAffected[0] === 1;
}

// Hàng chờ thư xác nhận đơn. Ghi cùng transaction tạo đơn: có đơn thì chắc chắn có thư chờ gửi.
// event_key duy nhất theo mã đơn nên gửi lại không tạo thư trùng.
async function insertConfirmationOutbox({ userId, orderId, eventKey }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  request.input("orderId", sql.Int, orderId);
  request.input("eventKey", sql.VarChar(128), eventKey);
  await request.query(`
    INSERT INTO email_outbox (user_id, order_id, event_key, kind, status, attempts, created_at)
    SELECT @userId, @orderId, @eventKey, 'order_confirmation', 'pending', 0, SYSUTCDATETIME()
    WHERE NOT EXISTS (SELECT 1 FROM email_outbox WHERE event_key = @eventKey)`);
}

// Dữ liệu cần cho thư xác nhận: email người nhận và trạng thái thư.
async function findConfirmationOutbox({ eventKey }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("eventKey", sql.VarChar(128), eventKey);
  const result = await request.query(`
    SELECT n.email_id, n.event_key, n.status, n.attempts, u.email, u.display_name
    FROM email_outbox n JOIN users u ON u.user_id = n.user_id
    WHERE n.event_key = @eventKey`);
  return result.recordset[0] || null;
}

async function claimConfirmation({ eventKey }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("eventKey", sql.VarChar(128), eventKey);
  const result = await request.query(`
    UPDATE email_outbox SET status='sending', attempts=attempts+1,
      first_attempt_at=COALESCE(first_attempt_at,SYSUTCDATETIME()),
      last_attempt_at=SYSUTCDATETIME(), last_error=NULL
    OUTPUT INSERTED.user_id, INSERTED.email_id, INSERTED.event_key, INSERTED.status, INSERTED.attempts
    WHERE event_key=@eventKey AND kind='order_confirmation' AND status IN ('pending','failed')
      AND attempts<8 AND (first_attempt_at IS NULL OR first_attempt_at>=DATEADD(minute,-14,SYSUTCDATETIME()))`);
  const claimed = result.recordset[0];
  if (!claimed) return null;
  const recipient = await db.createRequest(transaction);
  recipient.input("userId", sql.Int, claimed.user_id);
  const user = await recipient.query("SELECT email, display_name FROM users WHERE user_id=@userId");
  return { ...claimed, ...(user.recordset[0] || {}) };
}

async function listPendingConfirmations() {
  const request = await db.createRequest();
  await request.query(`UPDATE email_outbox SET status='failed', last_error=N'EMAIL_IDEMPOTENCY_WINDOW_EXPIRED'
    WHERE kind='order_confirmation' AND status IN ('pending','failed','sending')
      AND first_attempt_at < DATEADD(minute,-14,SYSUTCDATETIME())`);
  await request.query(`UPDATE email_outbox SET status='failed', last_error=N'EMAIL_RETRY_LEASE_EXPIRED'
    WHERE kind='order_confirmation' AND status='sending' AND last_attempt_at < DATEADD(minute,-5,SYSUTCDATETIME())`);
  const result = await request.query(`SELECT TOP (20) event_key, order_id FROM email_outbox
    WHERE kind='order_confirmation' AND status IN ('pending','failed') AND attempts<8
      AND (first_attempt_at IS NULL OR first_attempt_at>=DATEADD(minute,-14,SYSUTCDATETIME()))
    ORDER BY created_at,email_id`);
  return result.recordset;
}

async function markConfirmationSent({ eventKey }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("eventKey", sql.VarChar(128), eventKey);
  await request.query(`
    UPDATE email_outbox SET status = 'sent', sent_at = SYSUTCDATETIME(), last_error = NULL
    WHERE event_key = @eventKey AND kind = 'order_confirmation' AND status = 'sending'`);
}

async function markConfirmationFailed({ eventKey, errorCode }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("eventKey", sql.VarChar(128), eventKey);
  request.input("errorCode", sql.NVarChar(1024), String(errorCode || "EMAIL_ERROR").slice(0, 100));
  await request.query(`UPDATE email_outbox SET status='failed', last_error=@errorCode
    WHERE event_key=@eventKey AND kind='order_confirmation' AND status='sending'`);
}

async function findOrdersForAdmin({ start, end, payment, status, cancelRequested, keyword, limit = 50, offset = 0 }, transaction) {
  const request = await db.createRequest(transaction);
  const where = ["1 = 1"];
  if (status) {
    request.input("status", sql.VarChar(32), status);
    where.push("o.order_status = @status");
  }
  if (payment) {
    request.input("payment", sql.VarChar(32), payment);
    where.push("o.payment_status = @payment");
  }
  if (start) {
    request.input("startDate", sql.DateTime2, start);
    where.push("o.created_at >= @startDate");
  }
  if (end) {
    request.input("endDate", sql.DateTime2, end);
    where.push("o.created_at < @endDate");
  }
  if (cancelRequested) where.push("o.cancel_reason IS NOT NULL AND o.order_status <> 'cancelled'");
  if (keyword) {
    const literal = keyword.replace(/[!%_\[]/g, "!$&");
    request.input("keyword", sql.NVarChar(202), `%${literal}%`);
    where.push("(o.order_code LIKE @keyword ESCAPE '!' OR o.recipient_name LIKE @keyword ESCAPE '!' OR o.recipient_phone LIKE @keyword ESCAPE '!')");
  }
  request.input("limit", sql.Int, limit);
  request.input("offset", sql.Int, offset);
  const result = await request.query(`
    SELECT o.order_id, o.order_code, o.user_id, o.order_status, o.payment_method, o.payment_status, o.grand_total,
           o.recipient_name, o.recipient_phone, o.province, o.cancel_reason, o.created_at, o.updated_at,
           items.item_count, items.total_quantity, first_item.product_id, first_item.product_name_snapshot,
           customer_cancel.created_at AS customer_cancelled_at,
           COUNT(*) OVER () AS total_count
    FROM orders o
    OUTER APPLY (SELECT COUNT(*) AS item_count, SUM(quantity) AS total_quantity FROM order_items i WHERE i.order_id = o.order_id) items
    OUTER APPLY (SELECT TOP (1) product_id, product_name_snapshot FROM order_items i WHERE i.order_id = o.order_id ORDER BY i.order_item_id) first_item
    OUTER APPLY (SELECT TOP (1) h.created_at FROM order_status_history h WHERE h.order_id = o.order_id AND h.to_status = 'cancelled' AND h.actor_type = 'customer' ORDER BY h.history_id DESC) customer_cancel
    WHERE ${where.join(" AND ")}
    ORDER BY o.created_at DESC, o.order_id DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
}

module.exports = {
  findOrdersForAdmin,
  updateOrderStatus,
  insertOrder,
  setOrderCode,
  findOwnedOrders,
  findOrderById,
  insertConfirmationOutbox,
  findConfirmationOutbox,
  claimConfirmation,
  listPendingConfirmations,
  markConfirmationSent,
  markConfirmationFailed,
};
