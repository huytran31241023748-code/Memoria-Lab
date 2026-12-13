const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { orderFlags } = require('../src/services/orders/query.service');

const order = { order_id: 12, order_code: 'QA', payment_method: 'VNPAY', payment_status: 'unpaid',
  order_status: 'awaiting_payment', created_at: new Date(), items: [] };

async function detail(data) {
  const { createOrderViews } = await import('../../js/order-history/render.js');
  const { window } = new JSDOM('<main/>');
  return createOrderViews(window.document).detail({ order: { ...data, ...orderFlags(data) } });
}

test('nút Tiếp tục thanh toán chỉ hiện khi đơn còn được thanh toán', async () => {
  assert.match((await detail(order)).textContent, /Tiếp tục thanh toán/);
  for (const change of [
    { payment_status: 'paid', order_status: 'approved' },
    { order_status: 'cancelled' },
    { cancel_reason: 'Đổi ý' },
    { created_at: new Date(Date.now() - 2 * 86400000) },
  ]) {
    assert.doesNotMatch((await detail({ ...order, ...change })).textContent, /Tiếp tục thanh toán/);
  }
});

test('thành phẩm và trang kỷ niệm chỉ hiện sau khi đã thanh toán', async () => {
  const items = [{ product_id: 7, order_item_id: 4, product_name: 'Ảnh QR', design_id: 2, version_id: 3, memory_id: 9 }];
  assert.equal((await detail({ ...order, items })).querySelector('.order-file'), null);
  const paid = await detail({ ...order, items, payment_status: 'paid', order_status: 'approved' });
  assert.match(paid.textContent, /Ảnh QR/);
  assert.ok(paid.querySelector('a[href="memory-edit.html?order_item_id=4"]'));
});

test('SP7 tải bản có QR theo đơn, SP8 có hai file riêng', async () => {
  const { listFinalAssets } = await import('../../js/payment-result/result.js');
  const files = listFinalAssets({ ...order, items: [
    { product_id: 7, order_item_id: 4, design_id: 2, version_id: 3 },
    { product_id: 8, components: [{ component_no: 1, design_id: 1, version_id: 2 }, { component_no: 2, design_id: 3, version_id: 4 }] },
  ] });
  assert.deepEqual(files.map((file) => file.url),
    ['/api/orders/12/items/4/print', '/api/designs/1/assets/2/print', '/api/designs/3/assets/4/print']);
});
