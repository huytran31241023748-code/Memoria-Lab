// Vũ Huy: kiểm thử đề xuất với SQL Server THẬT — chỉ DB local MemoriaLab_Reco_Local đã chạy 031 + fixture local.
// Chạy từ gốc repo: npm --workspace backend run test:reco-sql
// Ca tự xóa sự kiện do chính nó tạo (theo visitor hash ngẫu nhiên) và khôi phục dữ liệu đã tạm đổi; không chạm Azure.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');
const model = require('../src/models/recommendations.model');
const { createRecommendationService } = require('../src/services/recommendations.service');

const LOCAL = ['127.0.0.1', 'localhost'].includes(process.env.SQL_SERVER) && process.env.SQL_DATABASE === 'MemoriaLab_Reco_Local';
const skip = LOCAL ? false : 'Chỉ chạy trên SQL local MemoriaLab_Reco_Local (.env.reco-local).';
const createdHashes = [];
const ids = data => data.items.map(item => item.productId);

async function userId(email) {
  const pool = await getPool();
  const result = await pool.request().input('email', sql.VarChar(254), email).query('SELECT user_id FROM dbo.users WHERE email = @email');
  assert.ok(result.recordset[0], `Thiếu ${email}: chạy seed-auth.js và fixture 031 local.`);
  return result.recordset[0].user_id;
}
const customer = async email => ({ id: await userId(email), role: 'customer' });

after(async () => {
  if (LOCAL && createdHashes.length) {
    const pool = await getPool();
    for (const hash of createdHashes) {
      await pool.request().input('hash', sql.Binary(32), hash).query('DELETE FROM dbo.recommendation_events WHERE visitor_hash = @hash;');
    }
  }
  await closePool();
});

test('đúng DB local, 031 đã áp dụng', { skip }, async () => {
  const pool = await getPool();
  const result = await pool.request().query(`SELECT DB_NAME() AS db, CAST(SERVERPROPERTY('EngineEdition') AS INT) AS edition,
    OBJECT_ID(N'dbo.recommendation_events') AS events_table`);
  assert.equal(result.recordset[0].db, 'MemoriaLab_Reco_Local');
  assert.notEqual(result.recordset[0].edition, 5, 'không phải Azure SQL');
  assert.ok(result.recordset[0].events_table);
});

test('CHECK và FK của recommendation_events chặn dữ liệu sai', { skip }, async () => {
  const pool = await getPool();
  const bad = [
    "INSERT INTO dbo.recommendation_events (event_type, product_id) VALUES ('view', 1)",
    "INSERT INTO dbo.recommendation_events (visitor_hash, event_type, product_id) VALUES (0x01, 'click', 1)",
    "INSERT INTO dbo.recommendation_events (visitor_hash, event_type) VALUES (0x01, 'search')",
    "INSERT INTO dbo.recommendation_events (visitor_hash, event_type, product_id, search_term) VALUES (0x01, 'view', 1, N'x')",
    "INSERT INTO dbo.recommendation_events (visitor_hash, event_type) VALUES (0x01, 'cart_add')",
    "INSERT INTO dbo.recommendation_events (visitor_hash, event_type, product_id) VALUES (0x01, 'view', 999999)",
    "INSERT INTO dbo.recommendation_events (user_id, event_type, product_id) VALUES (999999, 'view', 1)",
  ];
  for (const statement of bad) {
    await assert.rejects(pool.request().query(statement), /CHECK|FOREIGN KEY/, statement);
  }
});

test('TC05: chỉ đơn đã thanh toán, chưa hủy, chưa hoàn tiền mới là lịch sử mua', { skip }, async () => {
  const a = await model.loadSignals({ userId: (await customer('khach.a@example.test')).id, visitorHash: null });
  assert.deepEqual(a.purchases.map(row => row.productId), [1]);
  assert.ok(a.searches.some(row => row.query === 'khung ảnh gỗ'));
  const b = await model.loadSignals({ userId: (await customer('khach.b@example.test')).id, visitorHash: null });
  assert.deepEqual(b.purchases, [], 'đơn chưa thanh toán (SP5), đã hủy (SP3), đã hoàn tiền (SP2) không được tính');
  const global = await model.loadGlobalStats();
  assert.equal(global.popularity[3] ?? 0, 1, 'SP3 chỉ còn đơn M4, không cộng đơn hủy B2');
  assert.equal(global.popularity[2] ?? 0, 1, 'SP2 chỉ còn đơn M3, không cộng đơn hoàn tiền B3');
  assert.deepEqual(global.coPurchase, [{ a: 1, b: 4, count: 3 }], 'chỉ cặp đủ 3 khách độc lập');
});

test('đặc trưng sản phẩm lấy từ products + product_components; sản phẩm bị ẩn không được đề xuất', { skip }, async () => {
  const features = await model.loadProductFeatures();
  assert.equal(features.get(7).hasQr, true);
  assert.deepEqual(features.get(8).layouts.sort(), ['single', 'strip-3']);
  const pool = await getPool();
  const service = createRecommendationService();
  await pool.request().query('UPDATE dbo.products SET is_active = 0 WHERE product_id = 7');
  try {
    const hash = randomBytes(32);
    createdHashes.push(hash);
    await service.recordEvent({ body: { eventType: 'search', searchTerm: 'mã QR' }, visitorHash: hash }).catch(() => {});
    const data = await service.getRecommendations({ query: { limit: '8' }, visitorHash: hash });
    assert.ok(!ids(data).includes(7), ids(data).join(','));
    assert.equal(new Set(ids(data)).size, data.items.length, 'không trùng sản phẩm');
  } finally {
    await pool.request().query('UPDATE dbo.products SET is_active = 1 WHERE product_id = 7');
  }
});

test('TC04 + hai tài khoản: khách chỉ có đơn mua nhận gợi ý bổ trợ; khách A nhận danh sách khác', { skip }, async () => {
  const service = createRecommendationService();
  const buyer = await service.getRecommendations({ user: await customer('reco.mua3@example.test'), query: {}, visitorHash: null });
  assert.equal(buyer.state, 'purchase');
  assert.equal(buyer.title, 'Gợi ý tiếp theo dành cho bạn');
  assert.ok(!ids(buyer).slice(0, 2).some(id => id === 2 || id === 6), 'không lặp lại máy móc SP2/SP6 đã mua');
  assert.ok(buyer.items.some(item => /bạn đã mua/.test(item.reason)), JSON.stringify(buyer.items.map(i => i.reason)));

  const a = await service.getRecommendations({ user: await customer('khach.a@example.test'), query: {}, visitorHash: null });
  assert.equal(a.strategy, 'personalized');
  assert.deepEqual(a.basedOn, { searches: 1, views: 1, carts: 0, wishlists: 1, purchases: 1 });
  assert.ok(ids(a).includes(6) && ids(a).includes(4), ids(a).join(','));
  assert.ok(ids(a).indexOf(1) === -1 || ids(a).indexOf(1) > 1, 'sản phẩm đã mua không đứng đầu');
  assert.ok(a.items.every(item => item.name && Number.isFinite(item.price) && item.image && item.reason && item.detailUrl.endsWith('id=' + item.productId)));
  assert.notDeepEqual(ids(a), ids(buyer));

  const b = await service.getRecommendations({ user: await customer('khach.b@example.test'), query: {}, visitorHash: null });
  assert.equal(b.strategy, 'popular');
  assert.equal(b.state, 'new');
  assert.equal(b.items.length, 4);
});

test('TC02/TC03 khách vãng lai: ghi sự kiện thật, chống trùng, cá nhân hóa; không lộ lịch sử tài khoản trên máy dùng chung', { skip }, async () => {
  const hash = randomBytes(32);
  createdHashes.push(hash);
  const service = createRecommendationService();
  const record = body => service.recordEvent({ body, visitorHash: hash });
  assert.deepEqual(await record({ eventType: 'view', productId: 3 }), { recorded: true });
  assert.deepEqual(await record({ eventType: 'view', productId: 3 }), { recorded: false }, 'trùng trong 30 phút');
  assert.deepEqual(await record({ eventType: 'search', searchTerm: 'Quà sinh nhật' }), { recorded: true });
  assert.deepEqual(await record({ eventType: 'view', productId: 999 }), { recorded: false }, 'sản phẩm không tồn tại');
  assert.deepEqual(await record({ eventType: 'cart_add', productId: 4 }), { recorded: true });
  assert.deepEqual(await record({ eventType: 'wishlist_add', productId: 3 }), { recorded: true });

  const guest = await service.getRecommendations({ query: {}, visitorHash: hash });
  assert.equal(guest.strategy, 'personalized');
  assert.equal(guest.state, 'interest');
  assert.deepEqual(guest.basedOn, { searches: 1, views: 1, carts: 1, wishlists: 1, purchases: 0 });
  assert.ok(ids(guest).includes(3) && ids(guest).includes(5), ids(guest).join(','));

  // Khách B đăng nhập trên cùng máy: thấy lịch sử ẩn danh của cookie + của tài khoản B.
  const b = await customer('khach.b@example.test');
  assert.equal((await service.getRecommendations({ user: b, query: {}, visitorHash: hash })).basedOn.views, 1);
  await service.recordEvent({ user: b, body: { eventType: 'view', productId: 5 }, visitorHash: hash });
  // Đăng xuất: người sau dùng cùng máy không thấy SP5 mà B xem khi đăng nhập.
  assert.equal((await service.getRecommendations({ query: {}, visitorHash: hash })).basedOn.views, 1);
  // Một khách vãng lai khác không thấy gì của cookie này.
  assert.equal((await service.getRecommendations({ query: {}, visitorHash: randomBytes(32) })).state, 'new');

  const pool = await getPool();
  const stored = await pool.request().input('hash', sql.Binary(32), hash)
    .query('SELECT DATALENGTH(visitor_hash) AS bytes, user_id, event_type, search_term FROM dbo.recommendation_events WHERE visitor_hash = @hash ORDER BY event_id');
  assert.equal(stored.recordset.length, 5);
  assert.ok(stored.recordset.every(row => row.bytes === 32));
  assert.deepEqual(stored.recordset.map(row => row.user_id), [null, null, null, null, b.id]);
  assert.equal(stored.recordset[1].search_term, 'Quà sinh nhật');
});
