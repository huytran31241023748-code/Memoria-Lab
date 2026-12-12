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
