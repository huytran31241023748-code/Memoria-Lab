// Kiểm tra HTTP quyền Admin và luồng preview bằng dữ liệu/stream giả, giữ riêng hợp đồng print-files.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { createApp } = require('../src/app');
const sessions = require('../src/services/auth/session-manager');
const model = require('../src/models/admin/production-workspace.model');
const storage = require('../src/services/uploads/r2-storage.service');

test('workspace HTTP routes enforce role and stream preview while leaving print-files to PR49', async t => {
  const oldBase = process.env.APP_BASE_URL; process.env.APP_BASE_URL = 'https://memoria.example.test';
  const server = createApp({ serveFrontend: false }).listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
    if (oldBase === undefined) delete process.env.APP_BASE_URL; else process.env.APP_BASE_URL = oldBase; });
  let role = 'customer'; let reads = 0;
  t.mock.method(sessions, 'resolve', async () => ({ user: { id: 1, role } }));
  const row = { order_id: 9, order_item_id: 21, component_no: 2, product_id: 8, user_id: 2,
    design_id: 17, version_id: 42, version_no: 3, snapshot_valid: true, payment_status: 'paid', order_status: 'approved',
    print_file_id: 80, print_user_id: 2, print_purpose: 'print', print_status: 'ready', print_deleted_at: null,
    print_mime_type: 'image/png', print_width: 1, print_height: 1, print_size_bytes: 8, print_storage_key: 'private/key',
    preview_file_id: 79, preview_user_id: 2, preview_purpose: 'preview', preview_status: 'ready', preview_deleted_at: null,
    preview_mime_type: 'image/png', preview_width: 1, preview_height: 1, preview_size_bytes: 8, preview_storage_key: 'private/preview' };
  const png = Buffer.from([137,80,78,71,13,10,26,10]);
  t.mock.method(model, 'findApprovedPrint', async input => input.orderId === 9 && input.itemId === 21 && input.componentNo === 2 ? row : null);
  t.mock.method(model, 'listPrintJobs', async () => [row]);
  t.mock.method(model, 'findOrderHistory', async () => []);
  t.mock.method(storage, 'readObjectStream', async () => { reads++; return { body: Readable.from(png), contentLength: png.length }; });
  const base = `http://127.0.0.1:${server.address().port}/api/admin`;
  const headers = { Cookie: '__Host-memoria_session=' + 'A'.repeat(43) };
  const paths = ['/print-jobs', '/orders/9/print/detail?item_id=21&component_no=2', '/orders/9/print/preview?item_id=21&component_no=2'];
  for (const path of paths) {
    assert.equal((await fetch(base + path)).status, 401);
    assert.equal((await fetch(base + path, { headers })).status, 403);
  }
  assert.equal(reads, 0); role = 'admin';
  assert.equal((await fetch(base + '/orders/9/print/preview', { headers })).status, 400);
  assert.equal((await fetch(base + '/orders/9/print/preview?item_id=21&component_no=1', { headers })).status, 404);
  const detail = await fetch(base + paths[1], { headers }); assert.equal(detail.status, 200);
  assert.equal((await detail.json()).data.version_id, 42);
  const response = await fetch(base + paths[2], { headers }); assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.match(response.headers.get('content-disposition'), /inline;.*item-21-component-2-v3\.png/);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), png); assert.equal(reads, 1);
});
