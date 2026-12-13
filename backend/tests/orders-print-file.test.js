const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createOrderPrintDispatcher } = require("../src/services/orders/print-file.service");

test("print worker prepares only paid SP7 items returned by its pending queue", async () => {
  let query;
  const processed = [];
  let streamDestroyed = false;
  const dispatcher = createOrderPrintDispatcher({
    db: { getPool: async () => ({ request: () => ({ query: async (sql) => {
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
        print_file_status: status, print_file_attempts: attempts,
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
        status = this.values.retryable ? "pending" : "failed";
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
});

test("SP7 rejects disabled and out-of-bounds QR before a design can be saved", async () => {
  const { createCanvasConfig } = await import("../../js/studio/state.js");
  const { createDesign } = require("../src/validators/designs/persistence.validator");
  const config = { ...createCanvasConfig(1), qr_zone: { enabled: true, locked: true, x: 100, y: 1400, width: 160, height: 160 } };
  const validate = (qr) => createDesign({ body: {
    product_id: 7, template_code: "TPL-QR-01", canvas_config_json: { ...config, qr_zone: qr },
  } });
  assert.doesNotThrow(() => validate(config.qr_zone));
  assert.throws(() => validate({ ...config.qr_zone, enabled: false }), { code: "INVALID_DESIGN" });
  assert.throws(() => validate({ ...config.qr_zone, x: 99999 }), { code: "INVALID_DESIGN" });
});
