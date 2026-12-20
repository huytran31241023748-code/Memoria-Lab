// Vũ Huy: kiểm thử điều phối đề xuất với model giả lập và hợp đồng HTTP (không cần DB).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createRecommendationService } = require('../src/services/recommendations.service');
const { visitorCookieConfig, hashVisitorToken } = require('../src/utils/recommendations/visitor-cookie');
const { createApp } = require('../src/app');

const catalog = [
  { id: 1, name: 'Photostrip', price: 89000, image: 'a.jpg', category: 'photostrip', categoryName: 'Dải ảnh', description: '', specs: {}, filterAttributes: {} },
  { id: 4, name: 'Khung tranh', price: 159000, image: 'b.jpg', category: 'frames', categoryName: 'Khung', description: 'khung gỗ', specs: {}, filterAttributes: {} },
  { id: 5, name: 'Thiệp', price: 69000, image: 'c.jpg', category: 'cards', categoryName: 'Thiệp', description: '', specs: {}, filterAttributes: {} },
  { id: 9, name: 'Đã gỡ', price: 1, image: 'd.jpg', category: 'cards', categoryName: 'Thiệp', description: 'khung gỗ', specs: {}, filterAttributes: {} },
];
// SP9 có trong catalog nhưng không đủ điều kiện (bị gỡ/danh mục tắt) nên không có trong features.
const features = new Map([1, 4, 5].map(id => [id, { hasQr: false, layouts: ['single'], minPhotos: 1, maxPhotos: 1, basePrice: 1 }]));
const raw = (extra = {}) => ({ events: { views: [], carts: [], wishlists: [] }, stored: { views: [], carts: [], wishlists: [] }, searches: [], purchases: [], ...extra });
const visitorHash = Buffer.alloc(32, 7);

function fakeModel(overrides = {}) {
  const calls = { loadSignals: [], insertEvent: [] };
  const model = {
    loadSignals: async actor => { calls.loadSignals.push(actor); return raw(); },
    loadProductFeatures: async () => features,
    loadGlobalStats: async () => ({ popularity: { 4: 2 }, viewCounts: {}, coPurchase: [], relations: [] }),
    insertEvent: async event => { calls.insertEvent.push(event); return true; },
    ...overrides,
  };
  return { model, calls };
}

test('khách mới chưa có cookie: không đọc lịch sử, trả gợi ý phổ biến kèm sản phẩm đầy đủ', async () => {
  const { model, calls } = fakeModel();
  const service = createRecommendationService({ model, listCatalog: async () => catalog });
  const data = await service.getRecommendations({ user: undefined, query: {}, visitorHash: null });
  assert.equal(calls.loadSignals.length, 0);
  assert.equal(data.strategy, 'popular');
  assert.equal(data.state, 'new');
  assert.equal(data.title, 'Khám phá những món quà dành cho bạn');
  assert.deepEqual(data.items[0], { productId: 4, name: 'Khung tranh', price: 159000, image: 'b.jpg', detailUrl: 'product-detail.html?id=4',
    reason: 'Được nhiều khách chọn mua gần đây', reasonCode: 'popular', product: catalog[1] });
  assert.ok(!data.items.some(item => item.productId === 9), 'không đề xuất sản phẩm không đủ điều kiện');
  assert.ok(!('score' in data.items[0]), 'không trả điểm kỹ thuật');
  assert.deepEqual(data.basedOn, { searches: 0, views: 0, carts: 0, wishlists: 0, purchases: 0 });
});

test('khách hàng đăng nhập: đọc lịch sử theo tài khoản + cookie hiện tại, kết quả cá nhân hóa', async () => {
  const { model, calls } = fakeModel({
    loadSignals: async actor => { calls.loadSignals.push(actor); return raw({ searches: [{ query: 'khung gỗ', at: new Date() }] }); },
  });
  const service = createRecommendationService({ model, listCatalog: async () => catalog });
  const data = await service.getRecommendations({ user: { id: 9, role: 'customer' }, query: { limit: '2' }, visitorHash });
  assert.deepEqual(calls.loadSignals[0], { userId: 9, visitorHash });
  assert.equal(data.strategy, 'personalized');
  assert.equal(data.state, 'interest');
  assert.equal(data.title, 'Dựa trên những gì bạn quan tâm');
  assert.equal(data.items.length, 2);
  assert.equal(data.items[0].productId, 4);
  assert.equal(data.items[0].reason, 'Vì bạn đã tìm “khung gỗ”');
});

test('admin không được cá nhân hóa theo tài khoản; sự kiện ghi như khách vãng lai theo cookie', async () => {
  const { model, calls } = fakeModel();
  const service = createRecommendationService({ model, listCatalog: async () => catalog });
  await service.getRecommendations({ user: { id: 1, role: 'admin' }, query: {}, visitorHash });
  assert.deepEqual(calls.loadSignals[0], { userId: null, visitorHash });
  const result = await service.recordEvent({ user: { id: 1, role: 'admin' }, body: { eventType: 'search', searchTerm: '  Khung   ẢNH ' }, visitorHash });
  assert.deepEqual(result, { recorded: true });
  assert.deepEqual(calls.insertEvent[0], { type: 'search', searchTerm: 'Khung ẢNH', productId: null, userId: null, visitorHash });
});

test('khách hàng ghi sự kiện: user_id lấy từ phiên, bỏ qua user_id/visitor do client gửi', async () => {
  const { model, calls } = fakeModel();
  const service = createRecommendationService({ model, listCatalog: async () => catalog });
  for (const type of ['view', 'cart_add', 'wishlist_add']) {
    await service.recordEvent({ user: { id: 9, role: 'customer' }, body: { eventType: type, productId: 4, userId: 1, user_id: 1, visitorHash: 'x' }, visitorHash });
  }
  assert.deepEqual(calls.insertEvent.map(event => [event.type, event.userId, event.productId, event.visitorHash]),
    [['view', 9, 4, visitorHash], ['cart_add', 9, 4, visitorHash], ['wishlist_add', 9, 4, visitorHash]]);
});

test('đầu vào sai trả 400; DB lỗi trả 503 không lộ chi tiết; quá nhanh trả 429', async () => {
  const { model } = fakeModel({ loadGlobalStats: async () => { throw new Error('login failed for user secret'); } });
  let clock = 1000;
  const service = createRecommendationService({ model, listCatalog: async () => catalog, now: () => clock });
  await assert.rejects(service.getRecommendations({ query: { limit: '50' } }), { status: 400 });
  await assert.rejects(service.getRecommendations({ query: {} }), error => error.status === 503 && !/secret/.test(error.message));
  for (const body of [{ eventType: 'like', productId: 1 }, { eventType: 'product_view', productId: 1 }, { type: 'view', productId: 1 },
    { eventType: 'search', searchTerm: 'a' }, { eventType: 'search', query: 'khung' }, { eventType: 'view', productId: '1.5' },
    { eventType: 'cart_add' }, { eventType: 'wishlist_add', productId: -2 }, { eventType: 'search', searchTerm: 'x'.repeat(5000).replace(/x/g, ' ') }, null]) {
    await assert.rejects(service.recordEvent({ body, visitorHash }), { status: 400 }, JSON.stringify(body));
  }
  await assert.rejects(service.recordEvent({ body: { eventType: 'view', productId: 1 }, visitorHash: null }), { status: 400 });
  const burst = Buffer.alloc(32, 9);
  for (let i = 0; i < 40; i += 1) await service.recordEvent({ body: { eventType: 'view', productId: 1 }, visitorHash: burst });
  await assert.rejects(service.recordEvent({ body: { eventType: 'view', productId: 1 }, visitorHash: burst }),
    error => error.status === 429 && error.retryAfter > 0);
  clock += 61000;
  assert.deepEqual(await service.recordEvent({ body: { eventType: 'view', productId: 1 }, visitorHash: burst }), { recorded: true });
});

test('cookie khách: tên theo HTTP/HTTPS, 90 ngày, chỉ băm SHA-256', () => {
  const saved = { APP_BASE_URL: process.env.APP_BASE_URL, NODE_ENV: process.env.NODE_ENV };
  try {
    process.env.NODE_ENV = 'test';
    process.env.APP_BASE_URL = 'http://localhost:3999/';
    assert.equal(visitorCookieConfig({}).name, 'memoria_visitor_dev');
    assert.equal(visitorCookieConfig({}).options.secure, false);
    process.env.APP_BASE_URL = 'https://memoria.example/';
    const https = visitorCookieConfig({});
    assert.equal(https.name, '__Host-memoria_visitor');
    assert.deepEqual({ ...https.options }, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 90 * 24 * 3600 * 1000 });
    assert.equal(hashVisitorToken('a'.repeat(43)).length, 32);
  } finally {
    for (const [key, value] of Object.entries(saved)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  }
});

test('HTTP: cookie khách HttpOnly, không cache dùng chung, chặn Origin lạ, thiếu DB trả 503', async t => {
  const saved = { APP_BASE_URL: process.env.APP_BASE_URL, NODE_ENV: process.env.NODE_ENV, SQL_SERVER: process.env.SQL_SERVER };
  process.env.APP_BASE_URL = 'http://localhost:3999/';
  process.env.NODE_ENV = 'test';
  delete process.env.SQL_SERVER;
  const server = createApp({ serveFrontend: false }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(saved)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  });
  const base = `http://127.0.0.1:${server.address().port}/api/recommendations`;

  const home = await fetch(base);
  assert.equal(home.status, 503);
  assert.equal((await home.json()).error.code, 'RECOMMENDATION_UNAVAILABLE');
  assert.match(home.headers.get('cache-control'), /no-store/);
  const cookie = home.headers.getSetCookie().find(value => value.startsWith('memoria_visitor_dev='));
  assert.ok(cookie, 'cấp cookie khách');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.match(cookie, /Max-Age=7776000/);
  assert.match(cookie, /^memoria_visitor_dev=[A-Za-z0-9_-]{43};/);

  const body = '{"eventType":"search","searchTerm":"khung"}';
  const evil = await fetch(base + '/events', { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' }, body });
  assert.equal(evil.status, 403);
  const noOrigin = await fetch(base + '/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  assert.equal(noOrigin.status, 403);
  const invalid = await fetch(base + '/events', { method: 'POST', headers: { Origin: 'http://localhost:3999', 'Content-Type': 'application/json' }, body: '{"eventType":"search","searchTerm":"x"}' });
  assert.equal(invalid.status, 400);
  // Phiên giả không làm hỏng API công khai: optionalAuth coi như khách.
  const fakeSession = await fetch(base + '?limit=abc', { headers: { Cookie: 'memoria_session_dev=forged' } });
  assert.equal(fakeSession.status, 400);
});

test('khách đã có đơn thanh toán: tiêu đề "Gợi ý tiếp theo dành cho bạn", lý do nêu sản phẩm đã mua', async () => {
  const { model } = fakeModel({
    loadSignals: async () => raw({ purchases: [{ productId: 1, quantity: 1, paidAt: new Date() }] }),
  });
  const service = createRecommendationService({ model, listCatalog: async () => catalog });
  const data = await service.getRecommendations({ user: { id: 9, role: 'customer' }, query: { limit: '3' }, visitorHash });
  assert.equal(data.state, 'purchase');
  assert.equal(data.title, 'Gợi ý tiếp theo dành cho bạn');
  assert.equal(data.basedOn.purchases, 1);
  assert.notEqual(data.items[0].productId, 1);
  assert.match(data.items[0].reason, /Photostrip bạn đã mua/);
});

test('truy vấn DB quá thời gian: trả 503 để trang chủ tự ẩn/dự phòng, không treo', async () => {
  const { model } = fakeModel({ loadProductFeatures: () => new Promise(() => {}) });
  const service = createRecommendationService({ model, listCatalog: async () => catalog, timeoutMs: 30 });
  const started = Date.now();
  await assert.rejects(service.getRecommendations({ query: {}, visitorHash }), { status: 503, code: 'RECOMMENDATION_UNAVAILABLE' });
  assert.ok(Date.now() - started < 1000);
});
