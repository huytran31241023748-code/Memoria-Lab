const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { createApp } = require('../src/app');
let server, base;
before(async () => {
  server = createApp({ probeDatabase: async () => { throw new Error('password=private; SELECT secret'); } }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));
test('liveness báo server đang chạy nhưng không giả đã nối SQL', async () => {
  const res = await fetch(base + '/api/health');
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.data.database, 'not_checked');
  assert.equal(data.data.businessModulesImplemented, false);
});
test('readiness 503 khi SQL hỏng, không lộ lỗi/secret', async () => {
  const res = await fetch(base + '/api/ready');
  assert.equal(res.status, 503);
  const text = await res.text();
  assert.doesNotMatch(text, /password|private|SELECT secret/);
});
test('API sản phẩm đã có xử lý nhưng báo 503 khi SQL chưa cấu hình', async () => {
  const res = await fetch(base + '/api/products');
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error.code, 'DB_NOT_CONFIGURED');
});
test('giỏ và Admin không nhận danh tính tự khai từ trình duyệt', async () => {
  for (const url of ['/api/cart?userId=1','/api/admin/dashboard']) {
    const res = await fetch(base + url, { headers: { 'x-user-id': '1', 'x-role': 'admin' } });
    assert.equal(res.status, 401);
  }
});
test('callback VNPay chưa cấu hình không báo đã thanh toán', async () => {
  // Handler IPN đã triển khai (Vũ Huy); khi chưa có cấu hình VNPay thì trả 503, không xác nhận thanh toán.
  const res = await fetch(base + '/api/payments/vnpay/ipn?vnp_ResponseCode=00');
  assert.equal(res.status, 503);
  const payload = await res.json();
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, 'VNPAY_NOT_CONFIGURED');
  assert.equal(payload.RspCode, undefined);
});
test('từ chối JSON hỏng và trả lỗi nhất quán', async () => {
  const res = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'INVALID_JSON');
});
test('không phục vụ mã backend, .env, tài liệu hoặc node_modules', async () => {
  for (const url of ['/backend/src/app.js','/backend/.env','/.env','/package.json','/docs/QUY_UOC_DU_AN.md','/node_modules/express/package.json']) {
    assert.equal((await fetch(base + url)).status, 404, url);
  }
});
test('Express giữ nguyên HTML ngoài phần chân trang dùng chung', async () => {
  const root = path.resolve(__dirname, '../..');
  for (const file of fs.readdirSync(root).filter(name => name.endsWith('.html'))) {
    const res = await fetch(base + '/' + file);
    assert.equal(res.status, 200, file);
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const html = await res.text();
    const normalized = source.includes('<div data-site-footer></div>')
      ? html.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, '<div data-site-footer></div>')
      : html;
    assert.equal(normalized, source, file);
  }
});
test('ảnh/CSS/JS hiện có được phục vụ đúng đường dẫn', async () => {
  for (const url of ['/css/style.css','/js/products.js','/images/products/gallery/combo-overview.webp']) {
    const res = await fetch(base + url);
    assert.equal(res.status,200,url);
    assert.equal(res.headers.get('x-content-type-options'),'nosniff');
  }
});
test('API sai trả 404 JSON', async () => {
  const res = await fetch(base + '/api/does-not-exist');
  assert.equal(res.status,404);
  assert.equal((await res.json()).error.code,'API_NOT_FOUND');
});
test('readiness chỉ xác nhận kết nối, không giả schema đã hoàn thành', async () => {
  const app = createApp({probeDatabase:async()=>{}}).listen(0,'127.0.0.1');
  await once(app,'listening');
  try {
    const res = await fetch(`http://127.0.0.1:${app.address().port}/api/ready`);
    assert.equal(res.status,200);
    assert.equal((await res.json()).data.schemaVerified,false);
  } finally { await new Promise(resolve=>app.close(resolve)); }
});
