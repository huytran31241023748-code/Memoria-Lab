const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const { createAccountDesignService } = require('../src/services/designs/account.service');

// Kiểm tra đường dẫn mở lại từng loại bản nháp theo đúng phiên bản đã lưu.
test('nháp SP1–SP8 có đúng mã thiết kế và phiên bản dù chưa xuất ảnh', async () => {
  const rows = [1,2,3,4,5,6,7,8,8].map((product_id, i) => ({
    product_id, design_id: i+12, version_id: i+51, preview_ready: false,
  }));
  const list = createAccountDesignService(async () => rows);
  const cards = await list({user:{id:12}});
  assert.equal(cards.length, rows.length);
  for (const [i, card] of cards.entries()) {
    assert.equal(card.design_id, rows[i].design_id);
    assert.equal(card.version_id, rows[i].version_id);
    assert.equal(card.files[0].preview_url, null);
    assert.equal(card.files[0].download_url, null);
  }
});

// Dùng nhiều dòng đơn để phát hiện trường hợp gộp nhầm thiết kế giữa các đơn.
test('danh sách lấy chủ từ phiên, nhóm đúng hai file theo dòng combo đã thanh toán', async () => {
  const list = createAccountDesignService(async userId => {
    assert.equal(userId, 12);
    const combo = { order_item_id: 7, product_id: 8, product_name: 'Combo', order_id: 6, order_code: 'ML-6' };
    return [
      { ...combo, design_id: 10, version_id: 21, component_no: 1, print_ready: true },
      { ...combo, design_id: 11, version_id: 22, component_no: 2, preview_ready: true },
      { design_id: 10, version_id: 26, product_id: 2, product_name: 'Dải ảnh', print_ready: true },
    ];
  });
  const cards = await list({ user: { id: 12 }, query: { user_id: 99 } });
  assert.deepEqual(cards.map(card => card.status), ['ordered', 'draft']);
  assert.deepEqual(cards[0].files, [
    { component_no: 1, preview_url: null, download_url: '/api/designs/10/assets/21/print' },
    { component_no: 2, preview_url: '/api/designs/11/assets/22/preview', download_url: null },
  ]);
  assert.equal(cards[0].order_url, '/order-result.html?order=6');
  assert.equal(cards[1].edit_url, '/studio.html?designId=10');
  assert.equal(cards[1].files[0].download_url, null);
});

// Đối chiếu liên kết kỷ niệm với dòng sản phẩm hỗ trợ mã QR.
test('chỉ gắn link quản lý kỷ niệm vào dòng SP7 đủ điều kiện và giữ chặn tải bản in chưa ghép QR', async () => {
  const row = { product_id: 7, design_id: 48, version_id: 15, order_item_id: 9, print_ready: true };
  const list = createAccountDesignService(async () => [{ ...row, memory_eligible: true, memory_active: false }]);
  const [card] = await list({ user: { id: 1 } });
  assert.equal(card.memory_url, '/memory-edit.html?order_item_id=9');
  assert.equal(card.memory_active, false);
  assert.equal(card.files[0].download_url, null);
  await assert.rejects(list({ user: null }), { code: 'AUTH_REQUIRED' });
});

// Thử chuyển bộ lọc ngay trên trang tài khoản và kiểm tra các thẻ còn hiển thị.
test('mở #designs, lọc hai nhãn và xóa thẻ cũ khi phiên thay đổi', async t => {
  const root = resolve(__dirname, '../..');
  const dom = new JSDOM(readFileSync(resolve(root, 'account.html'), 'utf8'), { url: 'https://memoria.test/account.html#designs' });
  t.after(() => dom.window.close());
  const { document, CustomEvent } = dom.window;
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  const { mountAccountAddresses } = await import(pathToFileURL(resolve(root, 'js/account/addresses.js')).href);
  const { mountAccountDesigns } = await import(pathToFileURL(resolve(root, 'js/account/designs.js')).href);
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/designs/account');
    assert.equal(options.credentials, 'same-origin');
    return Response.json({ success: true, data: [
      { status: 'draft', product_name: 'Dải ảnh', product_id:7, design_id:10, version_id:52, edit_url:null, files: [] },
      { status: 'ordered', product_name: 'Combo', order_code: 'ML-1', order_url: '/order-result.html?order=1', files: [{preview_url:'/api/designs/1/assets/2/preview'}] },
    ] });
  });
  mountAccountAddresses(document);
  mountAccountDesigns(document);
  document.dispatchEvent(new CustomEvent('memoria:account-profile', { detail: { id: 12 } }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector('#profile').hidden, true);
  assert.equal(document.querySelector('#designs').hidden, false);
  assert.equal(document.querySelectorAll('.account-design-card').length, 2);
  assert.ok(document.querySelector('.account-design-card:first-child button.account-design-media'));
  const image = document.querySelector('.account-design-preview');
  assert.ok(image.closest('button'));
  image.click();
  assert.equal(document.querySelector('dialog[open] img').src, image.src);
  document.querySelector('dialog[open] button').click();
  document.querySelector('[data-design-filter="ordered"]').click();
  assert.equal(document.querySelector('.account-design-preview'), image);
  image.dispatchEvent(new dom.window.Event('error'));
  const retry = document.querySelector('.account-design-card:not([hidden]) .account-design-media');
  assert.equal(retry.textContent, 'Tải lại ảnh');
  retry.click();
  assert.equal(retry.querySelector('img').getAttribute('src'), '/api/designs/1/assets/2/preview');
  assert.equal(document.querySelector('.account-design-card:not([hidden]) h2').textContent, 'Combo');
  assert.equal(document.querySelectorAll('.account-design-card:not([hidden])').length, 1);
  assert.equal(document.querySelector('.account-design-card:not([hidden]) a[href^="/studio"]'), null);
  assert.ok(document.querySelector('[data-avatar-open]'));
  image.click();
  document.dispatchEvent(new CustomEvent('memoria:account-profile', { detail: null }));
  assert.equal(document.querySelector('.account-design-viewer'), null);
  assert.equal(document.querySelectorAll('.account-design-card').length, 0);
});
