const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');
const tick = () => new Promise(setImmediate);
const voucher = { voucher_id: 8, code: 'VELVET20', type: 'percent', value: 20, min_order: 500000,
  max_discount: 150000, scope: 'product', product_ids: [1, 3], usage_limit: 200, per_user_limit: 2,
  used_count: 142, remaining_count: 58, status: 'active', start_at: '2026-01-01T00:00:00Z', end_at: '2027-01-01T00:00:00Z' };
async function setup(t, request) {
  const dom = new JSDOM(readFileSync(resolve(__dirname, '../../admin.html'), 'utf8'), { url: 'http://localhost/admin.html#vouchers' });
  t.after(() => dom.window.close());
  // jsdom không mô phỏng đầy đủ hộp thoại native; ca này kiểm tra trạng thái mở và đóng.
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new dom.window.Event('close')); };
  const errors = [];
  dom.window.addEventListener('error', event => { errors.push(event.error); });
  t.after(() => assert.deepEqual(errors, []));
  const doc = dom.window.document, root = doc.querySelector('#admin-vouchers-content');
  const { manageAdminVouchers } = await import('../../js/admin/vouchers.js');
  const before = doc.querySelector('.admin-header').outerHTML;
  manageAdminVouchers(root, request, () => Date.parse('2026-12-13T00:00:00Z'));
  await tick();
  return { dom, doc, root, before };
}
test('Voucher renders safe cards, real usage, filters and detail without changing shell', async t => {
  const { root, doc, before, dom } = await setup(t, async () => ({ data: [voucher, { ...voucher, voucher_id: 9, code: '<img src=x>', type: 'fixed', status: 'paused' }] }));
  assert.equal(root.querySelectorAll('[data-voucher-card]').length, 2);
  assert.equal(root.querySelector('img'), null);
  assert.match(root.textContent, /142 \/ 200/);
  root.querySelector('[data-voucher-detail="8"]').click();
  assert.match(root.querySelector('[data-voucher-detail-body]').textContent, /150\.000/);
  assert.match(root.querySelector('[data-voucher-detail-body]').textContent, /1, 3/);
  assert.equal(doc.querySelector('.admin-header').outerHTML, before);
  root.querySelector('[data-voucher-detail-dialog] [data-voucher-close]').click();
  const filter = root.querySelector('[data-voucher-filter="status"]'); filter.value = 'paused';
  filter.dispatchEvent(new dom.window.Event('change'));
  assert.equal(root.querySelectorAll('[data-voucher-card]').length, 1);
});
test('pause needs confirmation, prevents duplicate requests, and failure keeps the old state', async t => {
  let finish; const calls = [];
  const { root } = await setup(t, async (path, options) => {
    calls.push({ path, options });
    if (options?.method) return new Promise((resolve, reject) => { finish = reject; });
    return { data: [voucher] };
  });
  root.querySelector('[data-voucher-toggle="8"]').click();
  assert.equal(calls.length, 1);
  root.querySelector('[data-voucher-confirm]').click();
  root.querySelector('[data-voucher-confirm]').click();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].path, 'admin/vouchers/8/pause');
  finish(Error('Không lưu được')); await tick();
  assert.equal(root.querySelector('[data-voucher-toggle]').getAttribute('aria-checked'), 'true');
  assert.match(root.querySelector('[data-voucher-confirm-message]').textContent, /Không lưu được/);
});
test('activation uses existing PUT and retains all rules and UTC dates', async t => {
  const calls = []; const paused = { ...voucher, status: 'paused' };
  const { root } = await setup(t, async (path, options) => { calls.push({ path, options }); return { data: [paused] }; });
  root.querySelector('[data-voucher-toggle]').click(); root.querySelector('[data-voucher-confirm]').click(); await tick();
  assert.equal(calls[1].options.method, 'PUT');
  const body = JSON.parse(calls[1].options.body);
  assert.equal(body.status, 'active'); assert.deepEqual(body.product_ids, [1, 3]);
  assert.equal(body.start_at, voucher.start_at); assert.equal(body.per_user_limit, 2);
  assert.equal('used_count' in body, false);
});
test('edit keeps existing fields and sends Vietnam datetime as UTC; failed save retains input', async t => {
  let sent;
  const { root, dom } = await setup(t, async (path, options) => {
    if (options?.method) { sent = JSON.parse(options.body); throw Object.assign(Error('Mã đã tồn tại'), { code: 'VOUCHER_CODE_EXISTS', status: 409 }); }
    return { data: [voucher] };
  });
  root.querySelector('[data-voucher-edit="8"]').click();
  const form = root.querySelector('[data-voucher-form]');
  assert.equal(form.elements.start_at.value, '2026-01-01T07:00');
  form.elements.code.value = 'NEW20';
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true })); await tick();
  assert.equal(sent.start_at, voucher.start_at.replace('Z', '.000Z'));
  assert.equal(sent.max_discount, 150000); assert.equal(sent.per_user_limit, 2);
  assert.equal(form.elements.code.value, 'NEW20');
  assert.equal(form.elements.code.getAttribute('aria-invalid'), 'true');
  assert.equal(root.querySelector('[data-voucher-form-dialog]').open, true);
});
test('load error supports retry and empty filter is distinct from an empty collection', async t => {
  let fail = true;
  const { root, dom } = await setup(t, async () => { if (fail) throw Error('Mất kết nối'); return { data: [voucher] }; });
  assert.match(root.textContent, /Không thể tải danh sách voucher/);
  fail = false; root.querySelector('[data-voucher-retry]').click(); await tick();
  const search = root.querySelector('[data-voucher-search]'); search.value = 'NONE'; search.dispatchEvent(new dom.window.Event('input'));
  assert.match(root.querySelector('[data-voucher-state]').textContent, /Không tìm thấy voucher phù hợp/);
  root.querySelector('[data-voucher-reset]').click();
  assert.equal(root.querySelectorAll('[data-voucher-card]').length, 1);
});
test('403 hides protected data and actions', async t => {
  const { root } = await setup(t, async () => { throw Object.assign(Error('Forbidden'), { status: 403 }); });
  assert.equal(root.querySelector('[data-voucher-create]').disabled, true);
  assert.equal(root.querySelectorAll('[data-voucher-card]').length, 0);
  assert.match(root.querySelector('[data-voucher-state]').textContent, /Admin/);
});
test('navigation drops delayed responses and loads fresh when returning; mounting twice is harmless', async t => {
  let finish; let calls = 0;
  const { root, dom } = await setup(t, () => { calls++; return new Promise(resolve => { finish = resolve; }); });
  const panel = root.closest('[data-admin-panel]');
  panel.hidden = true; panel.dispatchEvent(new dom.window.Event('admin:pagechange'));
  finish({ data: [voucher] }); await tick();
  assert.equal(root.querySelectorAll('[data-voucher-card]').length, 0);
  panel.hidden = false; panel.dispatchEvent(new dom.window.Event('admin:pagechange'));
  finish({ data: [voucher] }); await tick();
  const { manageAdminVouchers } = await import('../../js/admin/vouchers.js');
  manageAdminVouchers(root, () => { throw Error('Mounted twice'); });
  assert.equal(calls, 2); assert.equal(root.querySelectorAll('[data-voucher-card]').length, 1);
});
test('delete conflict remains visible, cancel does not mutate, retry after saved refresh only reads', async t => {
  const calls = []; let readCount = 0;
  const { root } = await setup(t, async (path, options) => {
    calls.push(options?.method || 'GET');
    if (options?.method === 'DELETE') throw Object.assign(Error('Voucher đã phát sinh sử dụng. Hãy tạm dừng mã.'), { status: 409 });
    if (!options?.method && ++readCount === 2) throw Error('Offline');
    return { data: [voucher] };
  });
  root.querySelector('[data-voucher-delete]').click();
  root.querySelector('[data-voucher-confirm-dialog] [data-voucher-close]').click();
  assert.deepEqual(calls, ['GET']);
  root.querySelector('[data-voucher-delete]').click(); root.querySelector('[data-voucher-confirm]').click(); await tick();
  assert.match(root.querySelector('[data-voucher-confirm-message]').textContent, /phát sinh sử dụng/);
  root.querySelector('[data-voucher-confirm-dialog] [data-voucher-close]').click();
  root.querySelector('[data-voucher-toggle]').click(); root.querySelector('[data-voucher-confirm]').click(); await tick();
  assert.match(root.querySelector('[data-voucher-message]').textContent, /Đã tạm ngừng/);
  root.querySelector('[data-voucher-retry]').click(); await tick();
  assert.deepEqual(calls, ['GET', 'DELETE', 'PATCH', 'GET', 'GET']);
});
test('create keeps optional limits null and validates date order before sending POST', async t => {
  const writes = [];
  const { root, dom } = await setup(t, async (path, options) => {
    if (options?.method) writes.push({ method: options.method, body: JSON.parse(options.body) });
    return { data: [] };
  });
  assert.match(root.querySelector('[data-voucher-state]').textContent, /Chưa có voucher nào/);
  root.querySelector('[data-voucher-create]').click();
  const form = root.querySelector('[data-voucher-form]');
  Object.entries({ code: 'FIXED30K', type: 'fixed', value: '30000', start_at: '2026-12-14T09:00', end_at: '2026-12-13T09:00' }).forEach(([key, value]) => { form.elements[key].value = value; });
  form.elements.type.dispatchEvent(new dom.window.Event('change'));
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true })); await tick();
  assert.equal(writes.length, 0); assert.match(root.querySelector('[data-voucher-form-message]').textContent, /kết thúc phải sau/);
  form.elements.end_at.value = '2026-12-15T09:00';
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true })); await tick();
  assert.equal(writes[0].method, 'POST');
  assert.deepEqual(writes[0].body, { code: 'FIXED30K', type: 'fixed', value: 30000, min_order: 0, max_discount: null,
    scope: 'all', product_ids: [], start_at: '2026-12-14T02:00:00.000Z', end_at: '2026-12-15T02:00:00.000Z',
    usage_limit: null, per_user_limit: null, status: 'active' });
});
test('status and period filters distinguish scheduled, expired, exhausted and paused; unlimited has no fake progress', async t => {
  const fixtures = [voucher, { ...voucher, voucher_id: 2, status: 'paused' },
    { ...voucher, voucher_id: 3, start_at: '2026-12-20T00:00:00Z' },
    { ...voucher, voucher_id: 4, end_at: '2026-12-10T00:00:00Z' },
    { ...voucher, voucher_id: 5, used_count: 200, remaining_count: 0 },
    { ...voucher, voucher_id: 6, usage_limit: null, remaining_count: null }];
  const { root, dom } = await setup(t, async () => ({ data: fixtures }));
  assert.equal(root.querySelector('[data-voucher-card="6"] [role="progressbar"]'), null);
  const filter = root.querySelector('[data-voucher-filter="status"]');
  for (const [value, expected] of [['active', 2], ['paused', 1], ['scheduled', 1], ['expired', 1], ['exhausted', 1]]) {
    filter.value = value; filter.dispatchEvent(new dom.window.Event('change'));
    assert.equal(root.querySelectorAll('[data-voucher-card]').length, expected);
  }
  root.querySelector('[data-voucher-reset]').click();
  const period = root.querySelector('[data-voucher-filter="period"]');
  period.value = 'upcoming'; period.dispatchEvent(new dom.window.Event('change'));
  assert.equal(root.querySelector('[data-voucher-card]').dataset.voucherCard, '3');
});

test('Voucher search icon and Enter apply the current keyword without reloading API data', async t => {
  let requests = 0;
  const {root,dom} = await setup(t, async () => { requests++; return {data:[voucher,{...voucher,voucher_id:9,code:'MEMORIA10'}]}; });
  const input = root.querySelector('[data-voucher-search]');
  input.value = 'VELVET'; root.querySelector('[data-voucher-search-apply]').click();
  assert.equal(root.querySelectorAll('[data-voucher-card]').length,1);
  assert.match(root.querySelector('[data-voucher-cards]').textContent,/VELVET20/);
  input.value = 'MISSING'; root.querySelector('[data-voucher-search-form]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  assert.match(root.querySelector('[data-voucher-state]').textContent,/Không tìm thấy voucher phù hợp/);
  input.value = ''; root.querySelector('[data-voucher-search-apply]').click();
  assert.equal(root.querySelectorAll('[data-voucher-card]').length,2); assert.equal(requests,1);
});
