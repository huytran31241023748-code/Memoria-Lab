// Kiểm tra worker SP7, lượt nhận việc hết hạn và đọc thành phẩm sẵn có bằng SQL/R2 giả lập.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createOrderPrintDispatcher } = require("../src/services/orders/print-file.service");

test("print worker prepares only paid SP7 items returned by its pending queue", async () => {
  let query;
  let cleanup;
  const processed = [];
  let streamDestroyed = false;
  const dispatcher = createOrderPrintDispatcher({
    db: { getPool: async () => ({ request: () => ({ query: async (sql) => {
      if (sql.includes("UPDATE oi")) { cleanup = sql; return {}; }
      query = sql;
      return { recordset: [{ order_id: 41, order_item_id: 72, user_id: 2 }] };
    } }) }) },
    processItem: async (command) => {
      processed.push(command);
      return { body: { destroy: () => { streamDestroyed = true; } } };
    },
  });
  await dispatcher.drainPendingOrderPrints();
  assert.match(query, /payment_status = 'paid'/);
  assert.match(query, /product_id = 7/);
  assert.match(cleanup, /print_file_attempts >= 5/);
  assert.match(cleanup, /print_file_claimed_at <= DATEADD/);
  assert.deepEqual(processed, [{ user: { id: 2 }, params: { orderId: "41", orderItemId: "72" } }]);
  assert.equal(streamDestroyed, true);
});

test("R2 timeout is retried and an expired worker cannot change a newer claim", async () => {
  const { getOrderItemPrint } = require("../src/services/orders/print-file.service");
  const { isConfirmedObjectFailure } = require("../src/services/uploads/r2-storage.service");
  let status = "pending";
  let liveToken;
  let expired = false;
  let attempts = 0;
  const waiting = [];
  class Request {
    values = {};
    input(name, _type, value) { this.values[name] = value; return this; }
    async query(sql) {
      if (sql.includes("UPDLOCK")) return { recordset: [{
        print_file_status: status, print_file_attempts: attempts, source_key: "print/source", public_code: "code",
        print_file_claimed_at: expired ? new Date(0) : new Date(),
      }] };
      if (sql.includes("print_file_attempts+1")) {
        status = "processing";
        liveToken = this.values.claimToken;
        attempts += 1;
        return {};
      }
      assert.match(sql, /print_file_claim_token=@claimToken AND print_file_id IS NULL/);
      if (this.values.claimToken === liveToken) {
        assert.match(sql, /print_file_attempts < 5/);
        status = this.values.retryable && attempts < 5 ? "pending" : "failed";
        liveToken = null;
      }
      return {};
    }
  }
  const db = {
    sql: { Request, Transaction: class { async begin() {} async commit() {} async rollback() {} } },
    getPool: async () => ({ request: () => new Request() }),
  };
  const fileStorage = {
    isConfirmedObjectFailure,
    readObject: async () => new Promise((_, reject) => waiting.push(reject)),
  };
  const command = { user: { id: 2 }, params: { orderId: "4", orderItemId: "7" } };
  const start = async () => {
    const promise = assert.rejects(getOrderItemPrint(command, { db, fileStorage }), { code: "ORDER_PRINT_UNAVAILABLE" });
    await new Promise((resolve) => setImmediate(resolve));
    return { promise };
  };
  const older = await start();
  expired = true;
  const newer = await start();
  waiting[0](new Error("R2 timeout"));
  await older.promise;
  assert.equal(status, "processing");
  waiting[1](new Error("R2 timeout"));
  await newer.promise;
  assert.equal(status, "pending");
  const retry = await start();
  assert.equal(attempts, 3);
  waiting[2](new Error("R2 timeout"));
  await retry.promise;
  assert.equal(status, "pending");
  for (const index of [3, 4]) {
    const next = await start();
    waiting[index](new Error("R2 timeout"));
    await next.promise;
  }
  assert.equal(attempts, 5);
  assert.equal(status, "failed");
});

test("SP7 rejects disabled and out-of-bounds QR before a design can be saved", async () => {
  const { createCanvasConfig } = await import("../../js/studio/state.js");
  const { createDesign } = require("../src/validators/designs/persistence.validator");
  const config = { ...createCanvasConfig(1), qr_zone: { enabled: true, locked: true, x: 259, y: 1440, width: 296, height: 296 } };
  const validate = (qr) => createDesign({ body: {
    product_id: 7, template_code: "TPL-QR-01", canvas_config_json: { ...config, qr_zone: qr },
  } });
  assert.doesNotThrow(() => validate(config.qr_zone));
  assert.throws(() => validate({ ...config.qr_zone, enabled: false }), { code: "INVALID_DESIGN" });
  assert.throws(() => validate({ ...config.qr_zone, width: 32, height: 32 }), { code: "INVALID_DESIGN" });
  assert.throws(() => validate({ ...config.qr_zone, x: 99999 }), { code: "INVALID_DESIGN" });
});

test("download reads an existing SP7 file even if the source is missing", async () => {
  const { getOrderItemPrint } = require("../src/services/orders/print-file.service");
  let streamKey;
  class Request {
    input() { return this; }
    async query(sql) {
      assert.match(sql, /LEFT JOIN dbo.files/);
      return { recordset: [{ print_file_id: 40, source_key: null }] };
    }
  }
  const db = {
    sql: { Request, Transaction: class { async begin() {} async commit() {} async rollback() {} } },
    getPool: async () => ({ request: () => ({ input() { return this; }, async query() {
      return { recordset: [{ file_id: 40, storage_key: "print/final", size_bytes: 20, mime_type: "image/png", status: "ready" }] };
    } }) }),
  };
  const fileStorage = { async readObjectStream({ storageKey }) {
    streamKey = storageKey;
    return { body: {}, contentLength: 20 };
  } };
  const file = await getOrderItemPrint({ user: { id: 2 }, params: { orderId: "4", orderItemId: "7" } }, { db, fileStorage });
  assert.equal(streamKey, "print/final");
  assert.equal(file.mimeType, "image/png");
});
