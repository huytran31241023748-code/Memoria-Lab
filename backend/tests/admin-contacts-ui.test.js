const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const tick = () => new Promise(resolve => setImmediate(resolve));
const makeItems = (count = 31) => Array.from({ length: count }, (_, i) => {
  const id = count - i;
  return { contact_id: id, full_name: `Khách thử ${id}`, email: `customer${id}@example.test`, phone: '0901234567',
    topic: ['product', 'order', 'feedback', 'other'][(id - 1) % 4], order_code: id % 2 ? `ML-${id}` : null,
    message: `Nội dung yêu cầu ${id}`, status: id % 3 ? 'new' : 'resolved', created_at: '2026-12-16T14:01:00Z', resolved_at: null };
});
const envelope = (items, next = null) => ({ success: true, data: { items, next_before: next } });
// Dữ liệu phân trang mô phỏng tách từng lô. Số liệu tổng chỉ được đối chiếu sau khi đọc hết các cursor.
function api(items) {
  return async (resource, options = {}) => {
    if (options.method === 'PATCH') {
      const id = Number(resource.split('/')[2]);
      const item = items.find(row => row.contact_id === id);
      Object.assign(item, JSON.parse(options.body));
      return { success: true, data: { contact_id: id, status: item.status, resolved_at: '2026-12-18T10:00:00Z' } };
    }
    const before = new URL(resource, 'https://memoria.test').searchParams.get('before');
    const remaining = items.filter(row => !before || row.contact_id < Number(before));
    const page = remaining.slice(0, 25).map(row => ({ ...row }));
    return envelope(page, remaining.length > 25 ? page.at(-1).contact_id : null);
  };
}
async function setup(t, request = api(makeItems())) {
  const dom = new JSDOM('<section data-admin-panel="contacts"><div id="admin-contacts-content"></div></section>', { url: 'https://memoria.test/admin.html#contacts' });
  const root = dom.window.document.querySelector('#admin-contacts-content');
  const { mountAdminContacts } = await import('../../js/admin/contacts.js');
  const app = mountAdminContacts(root, request);
  t.after(() => { app.dispose(); dom.window.close(); });
  return { dom, root, app };
}
const stat = (root, name) => root.querySelector(`[data-contact-stat="${name}"]`).textContent;
function change(dom, root, name, value) {
  const field = root.querySelector(`[data-contact-${name}]`);field.value = value;field.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

test('Contacts reads all cursor pages before reporting global statistics and paginates real records', async t => {
  const items = makeItems(), calls = [], request = api(items);
  const { root, app } = await setup(t, (path, opts) => { calls.push(path);return request(path, opts); });
  await app.ready;
  assert.equal(calls.length, 2);assert.match(calls[1], /before=7/);
  assert.equal(stat(root, 'total'), '31');assert.equal(stat(root, 'new'), '21');assert.equal(stat(root, 'resolved'), '10');
  assert.equal(root.querySelectorAll('[data-contact-select]').length, 6);
  assert.equal(root.querySelector('details'), null);
  root.querySelector('[data-contact-next]').click();
  assert.equal(root.querySelector('[data-contact-select]').dataset.contactSelect, '25');
  assert.match(root.querySelector('[data-contact-range]').textContent, /7–12.*31/);
  assert.equal(calls.length, 2, 'client pagination never treats one API page as the full dataset');
});

test('Contacts combines status and topic over every cursor page without changing global totals', async t => {
  const items = makeItems(), { root, dom, app } = await setup(t, api(items));await app.ready;
  change(dom, root, 'status', 'new');change(dom, root, 'topic', 'product');
  const expected = items.filter(row => row.status === 'new' && row.topic === 'product');
  assert.equal(root.querySelector('[data-contact-list-count]').textContent, `${expected.length} yêu cầu`);
  assert.equal(stat(root, 'total'), '31');assert.equal(stat(root, 'resolved'), '10');
  assert.ok(root.querySelector('[data-contact-detail]').textContent.includes('Tư vấn sản phẩm'));
  change(dom, root, 'topic', 'feedback');change(dom, root, 'status', 'resolved');
  assert.equal(root.querySelector('[data-contact-list-count]').textContent, `${items.filter(row => row.topic === 'feedback' && row.status === 'resolved').length} yêu cầu`);
});

test('Contacts safely renders full details and mobile selection/back keeps the selected card', async t => {
  const items = makeItems(2);items[0].full_name = '<img src=x onerror=alert(1)>';items[0].message = '<script>secret</script>\nDòng thứ hai';items[0].phone = null;items[0].order_code = null;
  const { root, app } = await setup(t, api(items));await app.ready;
  assert.equal(root.querySelector('img'), null);assert.equal(root.querySelector('script'), null);
  assert.match(root.querySelector('[data-contact-detail]').textContent, /<script>secret<\/script>/);
  assert.match(root.querySelector('[data-contact-detail]').textContent, /Không cung cấp/);
  root.querySelector('[data-contact-select="1"]').click();
  assert.equal(root.querySelector('[data-contact-select="1"]').getAttribute('aria-pressed'), 'true');
  assert.ok(root.classList.contains('ac-detail-open'));
  assert.match(root.querySelector('[data-contact-detail]').textContent, /customer1@example.test/);
  root.querySelector('[data-contact-back]').click();assert.equal(root.classList.contains('ac-detail-open'), false);
  assert.equal(root.ownerDocument.activeElement.dataset.contactSelect, '1');
});

test('Contacts loading waits for the final cursor and never fabricates totals from a partial read', async t => {
  let finish;
  const { root, app } = await setup(t, async path => path.includes('before=') ? new Promise(resolve => { finish = resolve; }) : envelope([makeItems(26)[0]], 26));
  await tick();assert.equal(stat(root, 'total'), '—');assert.match(root.textContent, /Đang tải/);assert.equal(root.querySelector('[data-contact-select]'), null);
  finish(envelope([{ ...makeItems(1)[0] }]));await app.ready;
  assert.equal(stat(root, 'total'), '2');
});

for (const mode of ['cursor', 'duplicate', 'missing', 'status']) test(`Contacts rejects incomplete or invalid snapshots: ${mode}`, async t => {
  const row = makeItems(1)[0];
  const { root, app } = await setup(t, async path => {
    if (mode === 'missing') return { success: true, data: { items: [row] } };
    if (mode === 'status') return envelope([{ ...row, status: 'other' }]);
    if (path.includes('before=')) return envelope([row]);
    return envelope([row], mode === 'cursor' ? 2 : 1);
  });await app.ready;
  assert.equal(stat(root, 'total'), '—');assert.equal(root.querySelector('[data-contact-select]'), null);assert.ok(root.querySelector('[data-contact-retry]'));
});

for (const status of [401, 403, 503]) test(`Contacts error ${status} clears private records/statistics and supports retry`, async t => {
  let fail = false;const request = api(makeItems(1));
  const { root, app } = await setup(t, async (...args) => { if (fail) throw Object.assign(Error('RAW_SQL_SECRET'), { status });return request(...args); });await app.ready;
  fail = true;await app.load();assert.equal(stat(root, 'total'), '—');assert.equal(root.querySelector('[data-contact-select]'), null);assert.doesNotMatch(root.textContent, /customer1|RAW_SQL_SECRET/);
  assert.equal(root.querySelector('[data-contact-login]').hidden, status !== 401);
  fail = false;root.querySelector('[data-contact-retry]').click();await tick();assert.equal(stat(root, 'total'), '1');
});

test('Contacts empty and filtered-empty show real zeros and separate messages', async t => {
  const { root, app } = await setup(t, async () => envelope([]));await app.ready;
  assert.equal(stat(root, 'total'), '0');assert.equal(stat(root, 'new'), '0');assert.equal(stat(root, 'resolved'), '0');assert.match(root.textContent, /Chưa có yêu cầu liên hệ/);
});

test('Contacts updates list, badge and totals only after a matching successful PATCH, and can reopen', async t => {
  let finish;const methods = [], row = { ...makeItems(1)[0], status: 'new' };
  const { root, app } = await setup(t, async (path, opts = {}) => { methods.push([path, opts]);return opts.method ? new Promise(resolve => { finish = resolve; }) : envelope([row]); });await app.ready;
  root.querySelector('[data-contact-action]').click();root.querySelector('[data-contact-action]').click();
  assert.equal(methods.length, 2);assert.equal(methods[1][0], 'admin/contacts/1/status');assert.equal(methods[1][1].method, 'PATCH');assert.deepEqual(JSON.parse(methods[1][1].body), { status: 'resolved' });
  assert.equal(stat(root, 'new'), '1');assert.equal(root.querySelector('[data-contact-toast]').hidden, true);
  finish({ success: true, data: { contact_id: 1, status: 'resolved' } });await tick();
  assert.equal(stat(root, 'new'), '0');assert.equal(stat(root, 'resolved'), '1');assert.match(root.querySelector('[data-contact-action]').textContent, /Mở lại/);assert.equal(root.querySelector('[data-contact-toast]').hidden, false);
  root.querySelector('[data-contact-action]').click();finish({ success: true, data: { contact_id: 1, status: 'new' } });await tick();assert.equal(stat(root, 'new'), '1');
});

for (const mode of ['failure', 'mismatch', 'denied']) test(`Contacts mutation ${mode} does not claim success or alter counts`, async t => {
  const { root, app } = await setup(t, async (path, opts) => {
    if (opts?.method) {
      if (mode === 'mismatch') return { success: true, data: { contact_id: 999, status: 'resolved' } };
      throw Object.assign(Error('INTERNAL'), { status: mode === 'denied' ? 403 : 503 });
    }
    return envelope(makeItems(1));
  });await app.ready;root.querySelector('[data-contact-action]').click();await tick();
  assert.equal(root.querySelector('[data-contact-toast]').hidden, true);assert.doesNotMatch(root.textContent, /INTERNAL/);
  if (mode === 'denied') { assert.equal(stat(root, 'total'), '—');assert.equal(root.querySelector('[data-contact-select]'), null); }
  else { assert.equal(stat(root, 'new'), '1');assert.match(root.querySelector('[data-contact-action-notice]').textContent, /Chưa cập nhật/); }
});

test('Contacts processing removes a nonmatching card and clamps an emptied final page', async t => {
  const items = makeItems(7).map(row => ({ ...row, status: 'new' }));
  const { root, dom, app } = await setup(t, api(items));await app.ready;change(dom, root, 'status', 'new');root.querySelector('[data-contact-next]').click();
  root.querySelector('[data-contact-select="1"]').click();root.querySelector('[data-contact-action]').click();await tick();
  assert.equal(root.querySelector('[data-contact-select="1"]'), null);assert.equal(root.querySelectorAll('[data-contact-select]').length, 6);assert.match(root.querySelector('[data-contact-range]').textContent, /1–6.*6/);assert.equal(stat(root, 'resolved'), '1');
});

// Mô phỏng người quản trị đổi mục trong lúc yêu cầu cũ chưa trả về.
test('Contacts ignores obsolete loads, mounts once, and clears data on navigation away', async t => {
  const pending=[];const { root, dom, app } = await setup(t, () => new Promise(resolve => pending.push(resolve)));
  const { mountAdminContacts } = await import('../../js/admin/contacts.js');assert.equal(mountAdminContacts(root), app);assert.equal(pending.length, 1);
  const newer=app.load();pending[1](envelope(makeItems(2)));await newer;pending[0](envelope(makeItems(1)));await app.ready;assert.equal(stat(root, 'total'), '2');
  dom.window.location.hash = '#orders';await new Promise(resolve => setTimeout(resolve, 20));assert.equal(root.querySelector('[data-contact-select]'), null);assert.equal(stat(root, 'total'), '—');assert.doesNotMatch(root.textContent, /customer2/);
});
