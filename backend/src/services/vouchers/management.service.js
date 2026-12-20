// Kiểm tra và lưu cấu hình voucher, phạm vi sản phẩm, giới hạn sử dụng trong transaction.
const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");

function invalid(message) {
  return new AppError(400, "VOUCHER_INVALID_INPUT", message);
}

function readVoucherId(params) {
  const id = Number(params.voucherId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw invalid("ID voucher không hợp lệ.");
  }
  return id;
}

function readInteger(value, label, { min = 1, max = Number.MAX_SAFE_INTEGER, optional = false } = {}) {
  if (value == null && optional) return null;
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw invalid(`${label} không hợp lệ.`);
  }
  return value;
}

function readDate(value, label) {
  const utcPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
  if (typeof value !== "string" || !utcPattern.test(value)) {
    throw invalid(`${label} phải là thời điểm ISO theo UTC.`);
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 19) !== value.slice(0, 19)) {
    throw invalid(`${label} không hợp lệ.`);
  }
  return date;
}

// Chuẩn hóa kiểu, mức giảm, giới hạn, thời gian và sản phẩm áp dụng trước khi vào giao dịch. Biểu thị cận không đặt bằng null theo hợp đồng API.
function readVoucher(body = {}) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const { type, value, scope, status } = body;

  if (!/^[A-Z0-9_-]{1,64}$/.test(code)) {
    throw invalid("Mã voucher chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới.");
  }
  if (type !== "percent" && type !== "fixed") {
    throw invalid("Loại giảm giá không hợp lệ.");
  }
  if (type === "fixed") {
    readInteger(value, "Mức giảm cố định");
  } else if (
    !Number.isFinite(value) || value <= 0 || value > 100 ||
    Number(value.toFixed(2)) !== value
  ) {
    throw invalid("Phần trăm giảm phải lớn hơn 0, tối đa 100 và có tối đa 2 chữ số thập phân.");
  }
  if (scope !== "all" && scope !== "product") {
    throw invalid("Phạm vi áp dụng không hợp lệ.");
  }
  if (status !== "active" && status !== "paused") {
    throw invalid("Trạng thái voucher không hợp lệ.");
  }

  const startAt = readDate(body.start_at, "Thời điểm bắt đầu");
  const endAt = readDate(body.end_at, "Thời điểm kết thúc");
  if (endAt <= startAt) {
    throw invalid("Thời điểm kết thúc phải sau thời điểm bắt đầu.");
  }

  let productIds = [];
  if (scope === "product") {
    if (!Array.isArray(body.product_ids) || body.product_ids.length === 0) {
      throw invalid("Chọn ít nhất một sản phẩm áp dụng.");
    }
    productIds = [...new Set(body.product_ids.map((id) =>
      readInteger(id, "ID sản phẩm", { max: 2147483647 })
    ))];
  }

  return {
    code, type, value, scope, status, startAt, endAt, productIds,
    minOrder: readInteger(body.min_order, "Tiền hàng tối thiểu", { min: 0 }),
    maxDiscount: readInteger(body.max_discount, "Trần giảm", { optional: true }),
    usageLimit: readInteger(body.usage_limit, "Giới hạn tổng", {
      max: 2147483647,
      optional: true
    }),
    perUserLimit: readInteger(body.per_user_limit, "Giới hạn mỗi tài khoản", {
      max: 2147483647,
      optional: true
    })
  };
}

async function inTransaction(operation) {
  const pool = await database.getPool();
  const transaction = new database.sql.Transaction(pool);
  await transaction.begin();

  try {
    const result = await operation(transaction);
    await transaction.commit();
    return result;
  } catch (error) {
    await transaction.rollback().catch(() => {});
    if (error.number === 2601 || error.number === 2627) {
      throw new AppError(409, "VOUCHER_CODE_EXISTS", "Mã voucher đã tồn tại.");
    }
    throw error;
  }
}

// Đếm cả lượt giữ và đã dùng; remaining_count=null biểu thị voucher không giới hạn tổng lượt.
async function listVouchers() {
  const pool = await database.getPool();
  const { recordset } = await pool.request().query(`
    SELECT v.voucher_id, v.code, v.type, v.value, v.min_order, v.max_discount,
           v.start_at, v.end_at, v.scope, v.usage_limit, v.per_user_limit, v.status,
           usage.total_used AS used_count,
           CASE
             WHEN v.usage_limit IS NULL THEN NULL
             WHEN usage.total_used >= v.usage_limit THEN 0
             ELSE v.usage_limit - usage.total_used
           END AS remaining_count,
           (
             SELECT vp.product_id
             FROM dbo.voucher_products AS vp
             WHERE vp.voucher_id = v.voucher_id
             ORDER BY vp.product_id
             FOR JSON PATH
           ) AS product_links
    FROM dbo.vouchers AS v
    CROSS APPLY (
      SELECT COUNT(*) AS total_used
      FROM dbo.voucher_redemptions AS r
      WHERE r.voucher_id = v.voucher_id AND r.state IN ('reserved', 'consumed')
    ) AS usage
    ORDER BY v.voucher_id DESC;
  `);

  return recordset.map(({ product_links, ...voucher }) => ({
    ...voucher,
    product_ids: JSON.parse(product_links || "[]").map((row) => row.product_id)
  }));
}

// Lưu voucher trong giao dịch để kiểm tra và ghi dữ liệu trên cùng một trạng thái cơ sở dữ liệu.
async function saveVoucher(voucher, voucherId = null) {
  return inTransaction(async (transaction) => {
    const { sql } = database;
    const request = new sql.Request(transaction);

    request.input("voucher_id", sql.Int, voucherId);
    request.input("code", sql.VarChar(64), voucher.code);
    request.input("type", sql.VarChar(16), voucher.type);
    request.input("value", sql.Decimal(19, 2), voucher.value);
    request.input("min_order", sql.Decimal(19, 0), voucher.minOrder);
    request.input("max_discount", sql.Decimal(19, 0), voucher.maxDiscount);
    request.input("start_at", sql.DateTime2, voucher.startAt);
    request.input("end_at", sql.DateTime2, voucher.endAt);
    request.input("scope", sql.VarChar(16), voucher.scope);
    request.input("usage_limit", sql.Int, voucher.usageLimit);
    request.input("per_user_limit", sql.Int, voucher.perUserLimit);
    request.input("status", sql.VarChar(16), voucher.status);

    const { recordset: [saved] } = await request.query(`
      IF @voucher_id IS NULL
      BEGIN
        INSERT INTO dbo.vouchers (
          code, type, value, min_order, max_discount, start_at, end_at,
          scope, usage_limit, per_user_limit, status
        )
        OUTPUT inserted.voucher_id
        VALUES (
          @code, @type, @value, @min_order, @max_discount, @start_at, @end_at,
          @scope, @usage_limit, @per_user_limit, @status
        );
      END
      ELSE
      BEGIN
        UPDATE dbo.vouchers
        SET code = @code, type = @type, value = @value, min_order = @min_order,
            max_discount = @max_discount, start_at = @start_at, end_at = @end_at,
            scope = @scope, usage_limit = @usage_limit,
            per_user_limit = @per_user_limit, status = @status
        OUTPUT inserted.voucher_id
        WHERE voucher_id = @voucher_id;
      END;
    `);

    if (!saved) {
      throw new AppError(404, "VOUCHER_NOT_FOUND", "Không tìm thấy voucher.");
    }

    const links = new sql.Request(transaction);
    links.input("voucher_id", sql.Int, saved.voucher_id);
    links.input("product_ids", sql.NVarChar(sql.MAX), JSON.stringify(voucher.productIds));

    const { recordset: [validation] } = await links.query(`
      IF EXISTS (
        SELECT 1
        FROM OPENJSON(@product_ids) WITH (product_id INT '$') AS wanted
        LEFT JOIN dbo.products AS p ON p.product_id = wanted.product_id
        WHERE p.product_id IS NULL
      )
      BEGIN
        SELECT 0 AS valid;
      END
      ELSE
      BEGIN
        DELETE FROM dbo.voucher_products WHERE voucher_id = @voucher_id;

        INSERT INTO dbo.voucher_products (voucher_id, product_id)
        SELECT @voucher_id, product_id
        FROM OPENJSON(@product_ids) WITH (product_id INT '$');

        SELECT 1 AS valid;
      END;
    `);

    if (validation.valid !== 1) {
      throw invalid("Có sản phẩm áp dụng không tồn tại.");
    }

    return saved;
  });
}

function createVoucher({ body }) {
  return saveVoucher(readVoucher(body));
}

function updateVoucher({ params, body }) {
  return saveVoucher(readVoucher(body), readVoucherId(params));
}

async function pauseVoucher({ params }) {
  const id = readVoucherId(params);
  const pool = await database.getPool();
  const request = pool.request().input("voucher_id", database.sql.Int, id);
  const { recordset: [voucher] } = await request.query(`
    UPDATE dbo.vouchers
    SET status = 'paused'
    OUTPUT inserted.voucher_id, inserted.status
    WHERE voucher_id = @voucher_id;
  `);

  if (!voucher) {
    throw new AppError(404, "VOUCHER_NOT_FOUND", "Không tìm thấy voucher.");
  }
  return voucher;
}

// Voucher đã có đơn/lượt sử dụng chỉ được tạm dừng; không xóa dấu vết phục vụ đối chiếu lịch sử.
async function deleteVoucher({ params }) {
  const id = readVoucherId(params);

  return inTransaction(async (transaction) => {
    const request = new database.sql.Request(transaction);
    request.input("voucher_id", database.sql.Int, id);

    const { recordset: [result] } = await request.query(`
      DECLARE @found INT;
      SELECT @found = voucher_id
      FROM dbo.vouchers WITH (UPDLOCK, HOLDLOCK)
      WHERE voucher_id = @voucher_id;

      IF @found IS NULL
        SELECT 'missing' AS outcome;
      ELSE IF EXISTS (
        SELECT 1 FROM dbo.voucher_redemptions WHERE voucher_id = @voucher_id
      ) OR EXISTS (
        SELECT 1 FROM dbo.orders WHERE voucher_id = @voucher_id
      )
        SELECT 'used' AS outcome;
      ELSE
      BEGIN
        DELETE FROM dbo.voucher_products WHERE voucher_id = @voucher_id;
        DELETE FROM dbo.vouchers WHERE voucher_id = @voucher_id;
        SELECT 'deleted' AS outcome;
      END;
    `);

    if (result.outcome === "missing") {
      throw new AppError(404, "VOUCHER_NOT_FOUND", "Không tìm thấy voucher.");
    }
    if (result.outcome === "used") {
      throw new AppError(409, "VOUCHER_IN_USE", "Voucher đã phát sinh sử dụng. Hãy tạm dừng mã.");
    }
    return { voucher_id: id };
  });
}

module.exports = { listVouchers, createVoucher, updateVoucher, pauseVoucher, deleteVoucher };
