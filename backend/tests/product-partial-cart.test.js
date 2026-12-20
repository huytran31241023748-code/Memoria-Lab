const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const photo = (slotIndex, fileId) => ({ slotIndex, fileId, state: fileId ? 'ready' : 'empty' });

test('Studio accepts a decimal cart id from a product handoff and rejects malformed ids', () => {
  const source = fs.readFileSync(path.join(__dirname, '../../js/studio/page.js'), 'utf8');
  const start = source.indexOf('  const requestedCartItemParam =');
  const end = source.indexOf('  let productHandoff', start);
  const parse = new Function('params', source.slice(start, end) + '\nreturn requestedCartItemId;');
  assert.equal(parse(new URLSearchParams('cart_item_id=72')), 72);
  assert.equal(parse(new URLSearchParams()), null);
  for (const id of ['abc', '0', '-1', '72x']) {
    assert.throws(() => parse(new URLSearchParams({ cart_item_id: id })), /Mã dòng giỏ/);
  }
});

// Giữ vị trí ảnh còn thiếu để ảnh đã tải không bị dồn sang ô khác.
test('partial photos retain empty positions and both SP8 components', async () => {
  const { collectPendingPhotoGroups } = await import('../../js/product-detail/studio-handoff.js');
  assert.deepEqual(collectPendingPhotoGroups({ productId: 8, ready: false, groups: [
    { photos: [photo(1, null), photo(2, 82), photo(3, null)] },
    { photos: [photo(1, null)] },
  ] }).map(g => g.file_ids), [[null, 82, null], [null]]);
  assert.deepEqual(collectPendingPhotoGroups({ productId: 1, ready: false,
    groups: [{ photos: [photo(1, 11), photo(2, null), photo(3, null)] }],
  })[0].file_ids, [11, null, null]);
});

// Kiểm tra điều kiện lưu tạm khi ảnh chưa được xác minh hoặc danh sách ảnh trống.
test('pending cart photos reject uploads that are not verified and reject empty selections', async () => {
  const { collectPendingPhotoGroups } = await import('../../js/product-detail/studio-handoff.js');
  const state = { productId: 7, ready: false, groups: [{ photos: [photo(1, 11), photo(2, null), photo(3, null)] }] };
  for (const uploadState of ['failed', 'uploading', 'needs-login']) {
    const invalid = structuredClone(state);
    invalid.groups[0].photos[1].state = uploadState;
    assert.throws(() => collectPendingPhotoGroups(invalid));
  }
  state.groups[0].photos[0] = photo(1, null);
  assert.throws(() => collectPendingPhotoGroups(state));
});

// Kiểm tra việc cập nhật đúng dòng giỏ SP7 khi bộ ảnh vẫn chưa hoàn thiện.
test('saving partial SP7 photos reuses cart line 72 without attaching a complete design', async () => {
  const { saveProductPhotosToCart } = await import('../../js/product-detail/studio-handoff.js');
  const saved = new Map();
  const calls = [];
  const result = await saveProductPhotosToCart({
    product: { id: 7 },
    photoState: { productId: 7, ready: false, groups: [{ photos: [photo(1, 71), photo(2, null), photo(3, null)] }] },
    documentRef: { querySelectorAll: () => [], querySelector: s => ({ value: s === '#quantity' ? '1' : '' }) },
    locationRef: { search: '?id=7&cart_item_id=72' },
    storage: { setItem: (k, v) => saved.set(k, v), removeItem: k => saved.delete(k) },
    optionAdapter: { optionCodes: () => ({}), optionLabels: () => ({}) },
    request: async (route, options) => {
      calls.push([route, options]);
      if (route === 'auth/me') return { data: { id: 1 } };
      if (route === 'cart') return { data: { items: [{ cart_item_id: 72, product_id: 7, quantity: 1, options: [], personal_note: '' }] } };
      throw Error('Unexpected mutation: ' + route);
    },
  });
  assert.equal(result.cart_item_id, 72);
  assert.deepEqual(JSON.parse(saved.get('memoria:product-pending-uploads:72')).groups[0].file_ids, [71, null, null]);
  assert.deepEqual(calls.map(([route]) => route), ['auth/me', 'cart']);
  assert.equal(Object.hasOwn(result, 'design_id'), false);
});

test('product uploader offers saving incomplete verified photos for both product groups', () => {
  const source = fs.readFileSync(path.join(__dirname, '../../js/product-detail/photo-upload.js'), 'utf8');
  for (const id of [1, 7]) {
    const dom = new JSDOM('<div class="product-detail"></div><button id="detail-add-to-cart"></button>', { url: 'https://memoria.test/product-detail.html?id=' + id, runScripts: 'outside-only' });
    const { window } = dom;
    let next = 0;
    window.MemoriaProductDetail = { appendPhotoSlot() {
      const slot = ++next;
      return { getState: () => slot === 1 ? 'ready' : 'empty', getFileId: () => slot === 1 ? 71 : null };
    } };
    window.eval(source);
    window.MemoriaProductDetail.buildPhotoUploader({ product: { id, photoUploadGroups: [{ count: 3 }] }, $: s => window.document.querySelector(s) });
    const buttons = [...window.document.querySelectorAll('.photostrip-customizer__continue')];
    const save = buttons.find(b => b.textContent.includes('Lưu ảnh'));
    assert.ok(save, 'A save action is available before all photos are present');
    assert.equal(save.hidden, false);
    assert.equal(save.disabled, false);
    const studio = buttons.find(b => b.textContent.includes('Studio'));
    if (studio) assert.equal(studio.disabled, true, 'An incomplete design cannot proceed to Studio');
    dom.window.close();
  }
});
