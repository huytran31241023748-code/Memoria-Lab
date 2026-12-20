// Kiểm tra workspace dùng phiên bản đã mua, tách thành phần SP8 và chặn file lỗi trước khi đọc kho giả.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const service = require('../src/services/admin/production-workspace.service');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64');
const admin = { id: 1, role: 'admin' };
const row = { order_id: 9, order_code: 'QA-PRINT-9', order_item_id: 21, component_no: null,
  user_id: 2, product_id: 1, product_name_snapshot: 'Tên lúc mua', spec_snapshot: '{}',
  design_id: 17, version_id: 42, version_no: 2, physical_size: '5x15', snapshot_valid: true,
  payment_status: 'paid', order_status: 'approved', updated_at: '2026-12-12T10:00:00Z',
  print_file_id: 80, print_user_id: 2, print_purpose: 'print', print_status: 'ready',
  print_mime_type: 'image/png', print_size_bytes: png.length, print_width: 1, print_height: 1,
  print_deleted_at: null, print_storage_key: 'private/print.png',
  preview_file_id: 79, preview_user_id: 2, preview_purpose: 'preview', preview_status: 'ready',
  preview_mime_type: 'image/png', preview_size_bytes: png.length, preview_width: 1, preview_height: 1,
  preview_deleted_at: null, preview_storage_key: 'private/preview.png' };

function setup(overrides = {}, rows) {
  let reads = 0; const selections = [];
  const svc = service.createPrintService({ model: {
    listPrintJobs: async () => rows || [{ ...row, ...overrides }],
    findApprovedPrint: async input => { selections.push(input); return { ...row, ...overrides }; },
    findOrderHistory: async () => [{ to_status: 'approved', created_at: row.updated_at, reason: 'Sandbox' }],
  }, storage: { readObjectStream: async () => { reads++; return { body: Readable.from(png), contentLength: png.length }; } } });
  return { svc, selections, reads: () => reads };
}
const command = () => ({ user: admin, params: { orderId: '9' }, query: { item_id: '21' } });

test('workspace preview requires authentication without taking over the print-files service', async () => {
  await assert.rejects(service.readPreview({}), { status: 401 });
});

test('list/detail reject non-admin and malformed selectors before accessing storage', async () => {
  const { svc, reads, selections } = setup();
  await assert.rejects(svc.listPrintJobs({}), { status: 401 });
  await assert.rejects(svc.readPreview({ ...command(), user: { id: 2, role: 'customer' } }), { status: 403 });
  for (const query of [{}, { item_id: '21', component_no: '3' }, { item_id: '1e1' }, { item_id: '21', version_id: '99' }]) {
    await assert.rejects(svc.readPreview({ ...command(), query }), { status: 400 });
  }
  for (const query of [{ page: '0' }, { q: ['x'] }, { file_status: 'fake' }, { production_status: 'fake' }]) {
    await assert.rejects(svc.listPrintJobs({ user: admin, query }), { status: 400 });
  }
  assert.equal(reads(), 0); assert.equal(selections.length, 0);
});

test('list exposes bought version and independent statuses without private file metadata', async () => {
  const { svc } = setup(); const data = await svc.listPrintJobs({ user: admin, query: {} });
  assert.equal(data.items[0].version_id, 42); assert.equal(data.items[0].version_no, 2);
  assert.equal(data.items[0].product_name, 'Tên lúc mua');
  assert.equal(data.items[0].file_status, 'ready');
  assert.equal(data.items[0].production_status, 'approved');
  assert.equal(data.items[0].download_eligible, true);
  assert.equal(data.items[0].download_enabled, false);
  assert.ok(!JSON.stringify(data).includes('private/'));
  assert.equal(data.items[0].download_url, null); assert.equal(data.items[0].print_file_id, 80);
});

test('SP8 preview selections pass the bought item/component and stream only that preview PNG', async () => {
  const { svc, selections } = setup({ product_id: 8, component_no: 2 });
  const image = await svc.readPreview({ ...command(), query: { item_id: '21', component_no: '2' } });
  assert.deepEqual(selections[0], { orderId: 9, itemId: 21, componentNo: 2 });
  const chunks = []; for await (const chunk of image.body) chunks.push(Buffer.from(chunk));
  assert.deepEqual(Buffer.concat(chunks), png); assert.equal(image.mimeType, 'image/png');
});

for (const [label, overrides] of [
  ['unpaid', { payment_status: 'unpaid' }], ['cancelled', { order_status: 'cancelled' }],
  ['missing snapshot', { snapshot_valid: false }], ['missing print', { print_file_id: null }],
  ['deleted', { print_deleted_at: row.updated_at }], ['source purpose', { print_purpose: 'source' }],
  ['wrong owner', { print_user_id: 99 }], ['JPEG', { print_mime_type: 'image/jpeg' }],
  ['pending', { print_status: 'pending' }], ['verifying', { print_status: 'verifying' }],
  ['processing', { print_status: 'processing' }], ['unavailable', { print_status: 'unavailable' }], ['failed', { print_status: 'failed' }],
  ['empty', { print_size_bytes: 0 }], ['oversize', { print_size_bytes: 20971521 }],
  ['missing dimensions', { print_width: null }], ['SP7 QR not composited', { product_id: 7, qr_linked: true }],
]) {
  test(`print blocks ${label} before R2 access and provides a reason`, async () => {
    const { svc, reads } = setup(overrides);
    const data = await svc.listPrintJobs({ user: admin, query: {} });
    assert.equal(data.items[0].download_enabled, false); assert.equal(data.items[0].download_eligible, false);
    assert.ok(data.items[0].download_reason); assert.equal(reads(), 0);
  });
}

test('download rejects a mismatched returned item/component even if model data is unexpected', async () => {
  const { svc, reads } = setup({ order_item_id: 99 });
  await assert.rejects(svc.readPreview(command()), { status: 404 }); assert.equal(reads(), 0);
});

test('preview requires a valid snapshot and preview file, but does not pretend unpaid print is downloadable', async () => {
  const { svc } = setup({ payment_status: 'unpaid' });
  assert.equal((await svc.readPreview(command())).mimeType, 'image/png');
  const detail = await svc.readPrintDetail(command());
  assert.equal(detail.download_enabled, false); assert.equal(detail.history.length, 1);
  assert.equal(detail.can_start_production, false); assert.equal(detail.can_retry_file, false);
});

test('list filters file errors independently of payment and paginates after filtering', async () => {
  const rows = [{ ...row, print_status: 'failed' }, { ...row, payment_status: 'unpaid' },
    { ...row, order_item_id: 22, print_mime_type: 'image/jpeg' }];
  const { svc } = setup({}, rows);
  const result = await svc.listPrintJobs({ user: admin, query: { file_status: 'error', page_size: '1', page: '2' } });
  assert.equal(result.total, 2); assert.equal(result.items[0].order_item_id, 22);
  assert.equal(result.summary.total, 3);
});

test('R2 size mismatch is rejected and destroys the returned stream', async () => {
  let destroyed = false;
  const svc = service.createPrintService({ model: { findApprovedPrint: async () => row },
    storage: { readObjectStream: async () => ({ contentLength: 999, body: { destroy() { destroyed = true; } } }) } });
  await assert.rejects(svc.readPreview(command()), { code: 'PRINT_FILE_METADATA_INVALID' });
  assert.equal(destroyed, true);
});
