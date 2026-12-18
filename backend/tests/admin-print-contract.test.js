// Kiểm tra chỉ bật tải sau khi danh sách file xác nhận đúng dòng và thành phần, không đoán URL dự phòng.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const item = { order_id: 9, order_item_id: 21, component_no: 2, print_file_id: 80, print_size_bytes: 100,
  download_eligible: true, download_enabled: false };
const file = { order_item_id: 21, component_no: 2, file_id: 80, status: 'ready', mime_type: 'image/png', size_bytes: 100 };

test('workspace resolves the raw PR49 file-list envelope and uses the exact file route', async () => {
  const { resolvePrintFile } = await import('../../js/admin/print-files.js');
  const result = await resolvePrintFile(item, async path => {
    assert.equal(path, 'admin/orders/9/print-files'); return { files: [file] };
  });
  assert.equal(result.download_enabled, true); assert.equal(result.download_url, '/api/admin/orders/9/print-files/80');
});
test('a missing PR49 endpoint locks the action without calling legacy print', async () => {
  const { resolvePrintFile } = await import('../../js/admin/print-files.js'); const calls = [];
  const result = await resolvePrintFile(item, async path => { calls.push(path); throw Object.assign(Error('not found'), { status: 404 }); });
  assert.deepEqual(calls, ['admin/orders/9/print-files']);
  assert.equal(result.download_enabled, false); assert.equal(result.download_url, null);
  assert.equal(result.download_error, 'PRINT_FILES_API_UNAVAILABLE'); assert.ok(result.download_reason);
});
for (const [name, wrong] of [
  ['other item', { order_item_id: 22 }], ['other component', { component_no: 1 }],
  ['other version file', { file_id: 99 }], ['not PNG', { mime_type: 'image/jpeg' }],
  ['not ready', { status: 'processing' }], ['different bytes', { size_bytes: 200 }],
]) test(`contract rejects ${name}`, async () => {
  const { resolvePrintFile } = await import('../../js/admin/print-files.js');
  const result = await resolvePrintFile(item, async () => ({ files: [{ ...file, ...wrong }] }));
  assert.equal(result.download_enabled, false); assert.equal(result.download_url, null);
});
test('payment/snapshot/QR blockers never become enabled by a file-list response', async () => {
  const { resolvePrintFile } = await import('../../js/admin/print-files.js');
  const result = await resolvePrintFile({ ...item, download_eligible: false, download_reason: 'Chờ PNG có QR.' },
    async () => { throw Error('Must not request'); });
  assert.equal(result.download_enabled, false); assert.equal(result.download_reason, 'Chờ PNG có QR.');
});
