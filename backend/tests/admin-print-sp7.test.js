// Kiểm tra file SP7 có QR của đúng dòng đơn, các điều kiện khóa tải và tương thích cột SQL tùy chọn.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createPrintService } = require('../src/services/admin/production-workspace.service');
const model = require('../src/models/admin/production-workspace.model');
const db = require('../src/models/payments/db-session.model');
const admin = { id: 1, role: 'admin' };
const row = { order_id: 5, order_item_id: 7, component_no: null, product_id: 7, user_id: 2,
  design_id: 20, version_id: 30, version_no: 1, snapshot_valid: true, qr_linked: true,
  payment_status: 'paid', order_status: 'approved', order_print_status: 'ready',
  print_file_id: 101, design_print_file_id: 100, print_user_id: 2, print_purpose: 'print', print_status: 'ready',
  print_deleted_at: null, print_mime_type: 'image/png', print_size_bytes: 1200,
  print_width: 591, print_height: 1772, print_storage_key: 'private/order-qr.png' };
function service(overrides = {}) {
  return createPrintService({ model: { listPrintJobs: async () => [{ ...row, ...overrides }],
    findApprovedPrint: async () => ({ ...row, ...overrides }), findOrderHistory: async () => [] },
    storage: { readObjectStream: async () => { throw Error('Workspace must not download directly'); } } });
}
test('SP7 workspace exposes the ready QR file of the bought order item; PR49 confirms it before enabling download', async () => {
  const item = (await service().listPrintJobs({ user: admin, query: {} })).items[0];
  assert.equal(item.file_status, 'ready'); assert.equal(item.print_file_id, 101);
  assert.equal(item.print_size_bytes, 1200); assert.equal(item.version_id, 30);
  assert.equal(item.download_eligible, true); assert.equal(item.download_enabled, false);
  const { resolvePrintFile } = await import('../../js/admin/print-files.js');
  const resolved = await resolvePrintFile(item, async path => {
    assert.equal(path, 'admin/orders/5/print-files');
    return { files: [{ order_item_id: 7, component_no: null, file_id: 101, status: 'ready', mime_type: 'image/png', size_bytes: 1200 }] };
  });
  assert.equal(resolved.download_enabled, true);
  assert.equal(resolved.download_url, '/api/admin/orders/5/print-files/101');
  const detail = await service().readPrintDetail({ user: admin, params: { orderId: '5' }, query: { item_id: '7' } });
  assert.equal(detail.can_start_production, false);
});
for (const [name, change, code] of [
  ['no QR link', { qr_linked: false }, 'PRINT_QR_NOT_READY'],
  ['only original design print', { order_print_status: null }, 'PRINT_QR_NOT_READY'],
  ['order points to original pre-QR PNG', { print_file_id: 100 }, 'PRINT_QR_NOT_READY'],
  ['pending QR', { order_print_status: 'pending', print_file_id: null }, 'PRINT_QR_NOT_READY'],
  ['processing QR', { order_print_status: 'processing', print_file_id: null }, 'PRINT_QR_NOT_READY'],
  ['failed QR', { order_print_status: 'failed', print_file_id: null }, 'PRINT_QR_NOT_READY'],
  ['unpaid', { payment_status: 'unpaid' }, 'PRINT_PAYMENT_REQUIRED'],
  ['cancelled', { order_status: 'cancelled' }, 'PRINT_ORDER_CANCELLED'],
  ['wrong bought snapshot', { snapshot_valid: false }, 'PRINT_SNAPSHOT_INVALID'],
  ['foreign owner', { print_user_id: 3 }, 'PRINT_FILE_NOT_READY'],
  ['wrong purpose', { print_purpose: 'preview' }, 'PRINT_FILE_NOT_READY'],
  ['not PNG', { print_mime_type: 'image/jpeg' }, 'PRINT_FILE_NOT_READY'],
  ['deleted', { print_deleted_at: '2026-12-13' }, 'PRINT_FILE_NOT_READY'],
  ['file processing', { print_status: 'processing' }, 'PRINT_FILE_NOT_READY'],
]) test(`SP7 locks ${name}`, async () => {
  const item = (await service(change).listPrintJobs({ user: admin, query: {} })).items[0];
  assert.equal(item.download_eligible, false); assert.equal(item.download_error, code);
  assert.ok(item.download_reason);
});
test('SP7 retains role checks before model reads', async () => {
  await assert.rejects(service().listPrintJobs({ user: { id: 2, role: 'customer' } }), { status: 403 });
  await assert.rejects(service().listPrintJobs({}), { status: 401 });
});
for (const [name, changed] of [['original pre-QR file', { file_id: 100 }], ['other item', { order_item_id: 8 }],
  ['component on a single-sided SP7', { component_no: 1 }], ['size mismatch', { size_bytes: 1300 }],
  ['processing', { status: 'processing' }], ['not PNG', { mime_type: 'image/jpeg' }]]) {
  test(`SP7 resolver rejects ${name}`, async () => {
    const { resolvePrintFile } = await import('../../js/admin/print-files.js');
    const item = { order_id: 5, order_item_id: 7, component_no: null, product_id: 7, print_file_id: 101, print_size_bytes: 1200, download_eligible: true };
    const result = await resolvePrintFile(item, async () => ({ files: [{ order_item_id: 7, component_no: null, file_id: 101, status: 'ready', mime_type: 'image/png', size_bytes: 1200, ...changed }] }));
    assert.equal(result.download_enabled, false); assert.equal(result.download_url, null);
  });
}
test('SP7 resolver locks API errors instead of substituting a design PNG', async () => {
  const { resolvePrintFile } = await import('../../js/admin/print-files.js');
  const result = await resolvePrintFile({ order_id: 5, download_eligible: true }, async () => { throw Object.assign(Error('Offline'), { status: 503 }); });
  assert.equal(result.download_enabled, false); assert.equal(result.download_error, 'PRINT_FILES_API_UNAVAILABLE');
});
for (const available of [false, true]) test(`workspace SQL handles order QR columns ${available ? 'present' : 'absent'} without requiring PR migrations`, async t => {
  const queries = [];
  t.mock.method(db, 'createRequest', async () => ({ input() { return this; }, async query(text) {
    queries.push(text); return queries.length === 1 ? { recordset: [{ has_order_print_columns: available }] } : { recordset: [] };
  } }));
  await model.listPrintJobs({ q: '' });
  assert.equal(queries.length, 2);
  if (available) assert.match(queries[1], /i\.print_file_id/);
  else { assert.doesNotMatch(queries[1], /i\.print_file_id|i\.print_file_status/); assert.match(queries[1], /order_print_status/); }
});
