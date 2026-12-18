// Kiểm tra tải lười, chi tiết, bộ lọc và tải PNG bằng JSDOM/API giả; lỗi không được báo thành công.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');
const tick = () => new Promise(setImmediate);
const item = { order_id: 9, order_code: 'QA-PRINT-9', order_item_id: 21, component_no: 2,
  product_id: 8, product_name: '<Combo lúc mua>', component_label: 'Khung', design_id: 17, design_code: 'DES-17',
  version_id: 42, version_no: 2, physical_size: '10x15', payment_status: 'paid', payment_label: 'Đã thanh toán',
  production_status: 'approved', production_label: 'Chờ sản xuất', file_status: 'ready', file_label: 'Sẵn sàng',
  download_eligible: true, download_enabled: false, print_file_id: 80, print_size_bytes: 4,
  download_reason: '', download_url: null,
  preview_url: null, updated_at: '2026-12-12T10:00:00Z' };
const data = items => ({ items, total: items.length, page: 1, page_size: 10,
  summary: { total: items.length, waiting: items.length, in_production: 0, file_errors: 0 } });
const fileListing = { files: [{ order_item_id: 21, component_no: 2, file_id: 80, status: 'ready', mime_type: 'image/png', size_bytes: 4 }] };

async function setup(t, request, binaryFetch) {
  const dom = new JSDOM(readFileSync(resolve(__dirname, '../../admin.html'), 'utf8'), { url: 'http://localhost/admin.html#print' });
  t.after(() => dom.window.close());
  const panel = dom.window.document.querySelector('[data-admin-panel="print"]');
  const root = panel.querySelector('#admin-print-content');
  const { mountAdminPrint } = await import('../../js/admin/print.js');
  const before = dom.window.document.querySelector('.admin-header').outerHTML;
  mountAdminPrint(dom.window.document, request, binaryFetch); mountAdminPrint(dom.window.document, request, binaryFetch);
  return { dom, panel, root, before };
}

test('print only loads on panel activation, mounts once and preserves shared header', async t => {
  const calls = [];
  const { dom, panel, root, before } = await setup(t, async path => { calls.push(path); return { success: true, data: data([item]) }; });
  assert.equal(calls.length, 0);
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true })); await tick();
  assert.equal(calls.length, 1);
  assert.match(root.textContent, /QA-PRINT-9/); assert.match(root.textContent, /<Combo lúc mua>/);
  assert.equal(root.querySelector('td Combo'), null);
  assert.equal(dom.window.document.querySelector('.admin-header').outerHTML, before);
  assert.equal(root.querySelector('[data-print-search]').placeholder, 'Tìm mã đơn, mã thiết kế, sản phẩm…');
});

test('quick and full details select the exact bought component and keep disabled reasons visible', async t => {
  const calls = [];
  const blocked = { ...item, product_id: 7, download_eligible: false, download_enabled: false, download_url: null,
    file_status: 'blocked', file_label: 'Chờ PNG có QR', download_reason: 'Chờ PNG đã ghép QR.' };
  const { dom, panel, root } = await setup(t, async path => {
    calls.push(path); return { success: true, data: path.startsWith('admin/print-jobs') ? data([blocked]) :
      { ...blocked, history: [], can_start_production: false, can_retry_file: false } };
  });
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true })); await tick();
  root.querySelector('[data-print-quick]').click(); await tick();
  assert.match(calls[1], /orders\/9\/print\/detail\?item_id=21&component_no=2/);
  root.querySelector('[data-print-full]').click(); await tick();
  const detail = root.querySelector('[data-print-detail]');
  assert.equal(detail.hidden, false); assert.match(detail.textContent, /Dòng đơn #21/);
  assert.match(detail.textContent, /Chờ PNG đã ghép QR/);
  assert.equal(detail.querySelector('[data-print-download]').disabled, true);
  assert.equal(detail.querySelector('[data-start-production]'), null);
});

test('search discards stale responses and distinguishes no-results from empty', async t => {
  const pending = [];
  const { dom, panel, root } = await setup(t, path => new Promise(resolve => pending.push({ path, resolve })));
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true }));
  const search = root.querySelector('[data-print-search]'); search.value = 'DES-17';
  root.querySelector('[data-print-search-form]').dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  assert.equal(pending.length, 2); assert.match(pending[1].path, /q=DES-17/);
  pending[1].resolve({ success: true, data: data([]) }); await tick();
  assert.match(root.textContent, /Không tìm thấy kết quả/);
  pending[0].resolve({ success: true, data: data([item]) }); await tick();
  assert.doesNotMatch(root.querySelector('[data-print-results]').textContent, /QA-PRINT-9/);
});

test('access denied provides a specific state without a fake successful job list', async t => {
  const { dom, panel, root } = await setup(t, async () => { throw Object.assign(Error('Từ chối'), { status: 403 }); });
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true })); await tick();
  assert.match(root.textContent, /Quyền truy cập không hợp lệ/);
  assert.equal(root.querySelector('[data-print-results]').hidden, true);
});

test('download fetches the selected component and only announces success after a PNG response', async t => {
  const urls = []; let clicked = 0;
  const { dom, panel, root } = await setup(t, async path => path.endsWith('/print-files') ? fileListing : ({ success: true,
    data: path.startsWith('admin/print-jobs') ? data([item]) : { ...item, history: [] } }),
  async url => { urls.push(url); return new Response(new Uint8Array([137,80,78,71]), { headers: { 'Content-Type': 'image/png' } }); });
  dom.window.URL.createObjectURL = () => 'blob:test-print'; dom.window.URL.revokeObjectURL = () => {};
  t.mock.method(dom.window.HTMLAnchorElement.prototype, 'click', function () { clicked++; assert.match(this.download, /tp2-v2\.png$/); });
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true })); await tick();
  root.querySelector('[data-print-open]').click(); await tick();
  root.querySelector('[data-print-download]').click(); await tick();
  assert.deepEqual(urls, ['/api/admin/orders/9/print-files/80']);
  assert.equal(clicked, 1); assert.equal(root.querySelector('[data-print-notice]').textContent, 'Đã tải file sản xuất.');
});

test('a rejected PNG download shows the server reason and never reports success', async t => {
  const { dom, panel, root } = await setup(t, async path => path.endsWith('/print-files') ? fileListing : ({ success: true,
    data: path.startsWith('admin/print-jobs') ? data([item]) : { ...item, history: [] } }),
  async () => Response.json({ error: { message: 'Đơn hàng đã hủy.' } }, { status: 409 }));
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true })); await tick();
  root.querySelector('[data-print-open]').click(); await tick();
  root.querySelector('[data-print-download]').click(); await tick();
  assert.equal(root.querySelector('[data-print-notice]').textContent, 'Đơn hàng đã hủy.');
});

test('missing print-files dependency leaves real detail visible with a locked action and reason', async t => {
  const calls = [];
  const { dom, panel, root } = await setup(t, async path => {
    calls.push(path);
    if (path.endsWith('/print-files')) throw Object.assign(Error('Unavailable'), { status: 404 });
    return { success: true, data: path.startsWith('admin/print-jobs') ? data([item]) : { ...item, history: [] } };
  });
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange', { bubbles: true })); await tick();
  root.querySelector('[data-print-open]').click(); await tick();
  assert.equal(root.querySelector('[data-print-download]').disabled, true);
  assert.match(root.querySelector('[data-print-detail]').textContent, /Chưa truy cập được file sản xuất/);
  assert.equal(calls.some(path => /\/print\?/.test(path)), false);
});
