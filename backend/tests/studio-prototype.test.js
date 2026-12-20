// Kiểm thử prototype Studio về payload sản phẩm/QR, combo và lịch sử, validation, PNG và vùng an toàn.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '../..');
function openPrototype() {
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'prototypes/studio/index.html'), 'utf8'), {
    url: 'https://memoria.test/prototypes/studio/', runScripts: 'outside-only'
  });
  const w = dom.window;
  const calls = [];
  const context = new Proxy({}, { get: (o, key) => o[key] || ((...args) => calls.push([key, ...args])) });
  w.HTMLCanvasElement.prototype.getContext = () => context;
  w.qrcode = () => ({ addData: (url) => calls.push(['qrUrl', url]), make() {}, getModuleCount: () => 33, isDark: () => true });
  w.Blob = Blob;
  w.eval(fs.readFileSync(path.join(root, 'prototypes/studio/studio-prototype.js'), 'utf8'));
  const click = (id) => w.document.getElementById(id).click();
  const payload = () => JSON.parse(w.document.getElementById('jsonViewer').value);
  return { dom, w, calls, click, payload };
}

test('Studio prototype: payload dùng ID mẫu số, hình học và lớp đúng quy ước; QR chỉ SP7', () => {
  const p = openPrototype();
  try {
    for (const [button, count, product] of [['btnLoadPhotostrip', 3, 1], ['btnLoadQR', 3, 7]]) {
      p.click(button);
      const d = p.payload();
      assert.equal(d.product_id, product);
      for (const key of ['design_id', 'version_id', 'template_id']) assert.ok(Number.isInteger(d[key]));
      assert.match(d.template_code, /^TPL-/);
      assert.equal(d.source_images.length, count);
      assert.ok(d.source_images.every(x => x.file_id === null));
      assert.equal(d.preview_file_id, null);
      assert.equal(d.print_file_id, null);
      assert.equal(d.z_index, undefined);
      assert.equal(d.print_file_url, undefined);
      assert.ok(d.image_transforms.every(x => Number.isInteger(x.slot_index) && x.width > 0 && x.height > 0 && Number.isInteger(x.z_index) && x.w === undefined));
      assert.ok(d.text_layers.every(x => Number.isInteger(x.z_index)));
      if (product === 7) {
        assert.equal(d.qr_zone.enabled, true);
        assert.equal(d.qr_zone.locked, true);
        assert.ok(d.qr_zone.width > 0);
        assert.equal(d.locked_zones[0].id, 'qr');
      } else assert.equal(d.qr_zone, null);
    }
    assert.ok(p.calls.filter(c => c[0] === 'qrUrl').every(c => c[1].startsWith('https://example.invalid/')));
  } finally { p.dom.window.close(); }
});

test('Studio prototype: combo giữ hai thiết kế độc lập khi chuyển, lưu/mở và Undo/Redo', () => {
  const p = openPrototype();
  try {
    p.click('btnLoadCombo');
    const input = p.w.document.getElementById('txtInput');
    input.value = 'Thiết kế thứ nhất'; p.click('btnUpdateText');
    const select = p.w.document.getElementById('comboSlotSelect');
    select.value = '1'; select.dispatchEvent(new p.w.Event('change'));
    input.value = 'Thiết kế thứ hai'; p.click('btnUpdateText');
    p.click('btnUndo'); assert.equal(input.value, 'Combo Khung ảnh');
    p.click('btnRedo'); assert.equal(input.value, 'Thiết kế thứ hai');
    p.click('btnSaveJson'); p.click('btnReloadJson');
    const d = p.payload();
    assert.ok(Number.isInteger(d.combo_group_id));
    assert.deepEqual(d.items.map(x => x.source_images.length), [3, 1]);
    assert.equal(new Set(d.items.map(x => x.design_id)).size, 2);
    assert.deepEqual(d.items.map(x => x.text_layers[0].content), ['Thiết kế thứ nhất', 'Thiết kế thứ hai']);
    assert.ok(d.items.every(x => x.qr_zone === null));
    assert.ok(p.w.localStorage.getItem('memoria_studio_proto_save_v3'));
    assert.equal(p.w.localStorage.getItem('memoria_studio_proto_save_v2'), null);
  } finally { p.dom.window.close(); }
});

test('Studio prototype: chặn chữ quá giới hạn, JSON lỗi và giữ bản lưu v2', () => {
  const p = openPrototype();
  try {
    const before = p.payload();
    p.w.document.getElementById('txtInput').value = 'x'.repeat(301);
    p.click('btnUpdateText'); assert.deepEqual(p.payload(), before);
    p.w.localStorage.setItem('memoria_studio_proto_save_v2', '{old}');
    p.w.localStorage.setItem('memoria_studio_proto_save_v3', '{broken');
    p.click('btnReloadJson');
    assert.match(p.w.document.getElementById('statusLog').textContent, /JSON bị lỗi/);
    assert.deepEqual(p.payload(), before);
    assert.equal(p.w.localStorage.getItem('memoria_studio_proto_save_v2'), '{old}');
  } finally { p.dom.window.close(); }
});

test('Studio prototype: PNG gắn 300 ppi, vùng an toàn đổi theo tỷ lệ và không giả file ID', async () => {
  const p = openPrototype();
  try {
    const blob = p.w.eval(`new Blob([new Uint8Array([137,80,78,71,13,10,26,10]), makePngChunk('IHDR', new Uint8Array(13)), makePngChunk('IEND', new Uint8Array())], {type:'image/png'})`);
    const result = await p.w.setPngResolution300Ppi(blob);
    const bytes = new Uint8Array(await result.arrayBuffer());
    let offset = 8, physical = 0;
    while (offset < bytes.length) {
      const length = new DataView(bytes.buffer).getUint32(offset);
      const type = String.fromCharCode(...bytes.slice(offset + 4, offset + 8));
      if (type === 'pHYs') {
        physical++;
        assert.equal(new DataView(bytes.buffer).getUint32(offset + 8), 11811);
        assert.equal(new DataView(bytes.buffer).getUint32(offset + 12), 11811);
        assert.equal(bytes[offset + 16], 1);
      }
      offset += length + 12;
    }
    assert.equal(physical, 1);
    const area = p.calls.find(c => c[0] === 'strokeRect');
    assert.ok(Math.abs(area[1] - 36 * 400 / 591) < 0.001);
    assert.equal(p.payload().print_file_id, null);
    const state = p.payload();
    assert.deepEqual(JSON.parse(JSON.stringify(p.w.getPrintSize(state))), {width:591,height:1772});
    assert.throws(() => p.w.renderQRCode({}, {...state, qr_zone:{...state.qr_zone,width:1,height:1}}, 2, 2), /296 px/);
  } finally { p.dom.window.close(); }
});
