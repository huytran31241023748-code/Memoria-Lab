// Giữ, tiêu thụ hoặc trả lượt voucher theo đơn; dùng cùng transaction với luồng đặt hàng/thanh toán.
const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");
const {
  assertVoucherAvailable,
  assertVoucherUsageAvailable
} = require("./eligibility.service");

async function reserveVoucherUsage(transaction, { voucherId, userId, orderId, paymentMethod }) {
  const method = String(paymentMethod).toLowerCase();

  if (method !== "cod" && method !== "vnpay") {
    throw new AppError(400, "VOUCHER_INVALID_PAYMENT_METHOD", "Phương thức thanh toán không hợp lệ.");
  }

  // Khóa voucher trước khi đếm và giữ lượt, tránh vượt hạn mức khi nhiều đơn đặt đồng thời.
  const lockRequest = new database.sql.Request(transaction);
  lockRequest.input("voucher_id", database.sql.Int, voucherId);

  const { recordset: [voucher] } = await lockRequest.query(`
    DECLARE @now DATETIME2 = SYSUTCDATETIME();

    SELECT voucher_id, status, usage_limit, per_user_limit,
           CASE WHEN @now < start_at THEN 1 ELSE 0 END AS not_started,
           CASE WHEN @now >= end_at THEN 1 ELSE 0 END AS expired
    FROM dbo.vouchers WITH (UPDLOCK, HOLDLOCK)
    WHERE voucher_id = @voucher_id;
  `);

  const orderRequest = new database.sql.Request(transaction);
  orderRequest.input("order_id", database.sql.Int, orderId);

  const { recordset: [existing] } = await orderRequest.query(`
    SELECT voucher_id, user_id
    FROM dbo.voucher_redemptions WITH (UPDLOCK, HOLDLOCK)
    WHERE order_id = @order_id;
  `);

  // Gọi lặp cùng voucher và chủ đơn không tạo lượt mới; đơn đã gắn voucher khác thì báo xung đột.
  if (existing) {
    if (existing.voucher_id === voucherId && existing.user_id === userId) {
      return;
    }

    throw new AppError(409, "VOUCHER_ORDER_CONFLICT", "Đơn hàng đã có một lượt voucher khác.");
  }

  assertVoucherAvailable(voucher);
  await assertVoucherUsageAvailable(transaction, voucher, userId);

  const insertRequest = new database.sql.Request(transaction);
  insertRequest.input("voucher_id", database.sql.Int, voucherId);
  insertRequest.input("order_id", database.sql.Int, orderId);
  insertRequest.input("user_id", database.sql.Int, userId);
  insertRequest.input("state", database.sql.VarChar(16), method === "cod" ? "consumed" : "reserved");

  await insertRequest.query(`
    DECLARE @now DATETIME2 = SYSUTCDATETIME();

    INSERT INTO dbo.voucher_redemptions (
      voucher_id, order_id, user_id, state, reserved_at, consumed_at
    )
    VALUES (
      @voucher_id, @order_id, @user_id, @state, @now,
      CASE WHEN @state = 'consumed' THEN @now ELSE NULL END
    );
  `);
}

// Chỉ đổi reserved sang consumed khi thanh toán xác nhận; callback lặp không tiêu thụ thêm lượt.
async function consumeVoucherUsage(transaction, { orderId }) {
  const request = new database.sql.Request(transaction);
  request.input("order_id", database.sql.Int, orderId);

  await request.query(`
    UPDATE dbo.voucher_redemptions
    SET state = 'consumed', consumed_at = SYSUTCDATETIME()
    WHERE order_id = @order_id AND state = 'reserved';
  `);
}

async function releaseVoucherUsage(transaction, { orderId, actorUserId, reason }) {
  const request = new database.sql.Request(transaction);
  request.input("order_id", database.sql.Int, orderId);

  await request.query(`
    UPDATE dbo.voucher_redemptions
    SET state = 'released', released_at = SYSUTCDATETIME()
    WHERE order_id = @order_id AND state IN ('reserved', 'consumed');
  `);
}

module.exports = {
  reserveVoucherUsage,
  consumeVoucherUsage,
  releaseVoucherUsage
};