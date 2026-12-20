// Vũ Huy: kiểm thử bộ chấm điểm Hybrid (hàm thuần, không cần DB).
// Danh mục dưới đây chép thuộc tính thật của SP1–SP8 (products + product_components) đã khảo sát ngày 18/12/2026.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rankRecommendations, decay, featureVector, cosine } = require('../src/services/recommendations/recommendation-score.service');
const { normalizeText, tokenize, detectIntents } = require('../src/services/recommendations/text');
const { buildProfile } = require('../src/services/recommendations/profile.service');

const NOW = Date.parse('2026-12-18T00:00:00Z');
const daysAgo = days => new Date(NOW - days * 86400000);
const CATEGORY = { photostrip: 'Dải ảnh', cards: 'Thiệp & Postcard', frames: 'Khung tranh & Scrapbook', combo: 'Combo' };
const product = (id, category, name, price, description, features, filterAttributes) => ({
  id, category, categoryName: CATEGORY[category], name, price, description, specs: {},
  filterAttributes: { styles: [], materials: [], sizes: [], ...filterAttributes }, features: { basePrice: price, ...features },
});
const catalog = [
  product(1, 'photostrip', 'Photostrip 1×3 – Hàn Quốc', 89000, 'Dải ảnh cá nhân hóa 3 khung, phong cách Hàn Quốc; phù hợp lưu giữ khoảnh khắc cùng bạn bè hoặc người thương.',
    { hasQr: false, layouts: ['strip-3'], minPhotos: 3, maxPhotos: 3 }, { styles: ['Hàn Quốc'], materials: ['Giấy ảnh bóng', 'Giấy mỹ thuật nhám'], sizes: ['5 × 15 cm'] }),
  product(2, 'photostrip', 'Photostrip 1×4 – Vintage', 99000, 'Bốn khung ảnh, tông màu hoài cổ và một lời nhắn dành riêng cho người bạn trân quý.',
    { hasQr: false, layouts: ['strip-4'], minPhotos: 4, maxPhotos: 4 }, { styles: ['Vintage'], materials: ['Giấy ảnh mờ'], sizes: ['5 × 15 cm'] }),
  product(3, 'cards', 'Postcard 2×2 – Y2K', 129000, 'Bốn khoảnh khắc trong một tấm postcard Y2K, kết hợp ảnh và lời nhắn mang dấu ấn riêng.',
    { hasQr: false, layouts: ['grid-2'], minPhotos: 4, maxPhotos: 4 }, { styles: ['Y2K'], materials: ['Giấy ảnh'], sizes: ['10 × 15 cm'] }),
  product(4, 'frames', 'Khung tranh Desktop Custom', 159000, 'Mang bộ ảnh hoặc scrapbook ngắn lên chiếc khung để bàn dành cho góc nhỏ của bạn.',
    { hasQr: false, layouts: ['single'], minPhotos: 1, maxPhotos: 1 }, { materials: ['Gỗ MDF'], sizes: ['10 × 15 cm'] }),
  product(5, 'cards', 'Thiệp kỷ niệm cá nhân hóa', 69000, 'Thêm ảnh và lời chúc để gửi một lời cảm ơn, lời chúc mừng hoặc điều bạn muốn nói.',
    { hasQr: false, layouts: ['single'], minPhotos: 1, maxPhotos: 1 }, { materials: ['Giấy bìa mỹ thuật'], sizes: ['A5'] }),
  product(6, 'frames', 'Scrapbook để bàn', 149000, 'Một trang kỷ niệm khổ A5 kèm đế trưng bày, kết hợp ảnh, ghi chú và sticker theo chủ đề của bạn.',
    { hasQr: false, layouts: ['stack-3'], minPhotos: 3, maxPhotos: 3 }, { materials: ['Giấy mỹ thuật nhám'], sizes: ['A5'] }),
  product(7, 'photostrip', 'Dải ảnh + QR Digital Keepsake', 119000, 'Một dải ảnh 5 × 15 cm và mã QR kết nối những khoảnh khắc, lời nhắn, nhạc nền.',
    { hasQr: true, layouts: ['strip-3'], minPhotos: 3, maxPhotos: 3 }, { materials: ['Giấy ảnh bóng'], sizes: ['5 × 15 cm'] }),
  product(8, 'combo', 'Set quà combo Photostrip + Frame', 249000, 'Một photostrip và một khung để bàn, đồng bộ phong cách để trao tặng kỷ niệm.',
    { hasQr: false, layouts: ['strip-3', 'single'], minPhotos: 1, maxPhotos: 3 }, { materials: ['Giấy ảnh bóng', 'Gỗ MDF'], sizes: ['5 × 15 cm', '10 × 15 cm'] }),
];
const ids = result => result.items.map(item => item.productId);
const rank = (signals, global = {}, limit = 4) => rankRecommendations({ products: catalog, signals, global, limit, now: NOW });

test('chuẩn hóa tiếng Việt, nhận ý định quà tặng, cosine đặc trưng', () => {
  assert.equal(normalizeText('  Khung ẢNH   Đẹp! '), 'khung anh dep');
  assert.deepEqual(tokenize('Thiệp cho mẹ và bố'), ['thiep', 'me', 'bo']);
  assert.equal(decay(daysAgo(14), NOW, 14).toFixed(3), '0.500');
  assert.deepEqual(detectIntents('Quà sinh nhật cho bạn').map(intent => intent.label), ['quà sinh nhật']);
  assert.deepEqual(detectIntents('dải ảnh có mã QR').map(intent => intent.label), ['mã QR']);
  const v1 = featureVector(catalog[0]); const v7 = featureVector(catalog[6]); const v5 = featureVector(catalog[4]);
  assert.ok(cosine(v1, v7) > cosine(v1, v5), 'SP1 giống SP7 (cùng dải ảnh 3 khung) hơn SP5');
});

test('TC01 khách mới: không tín hiệu -> dự phòng bán chạy, đủ số lượng, lý do phổ biến/khám phá', () => {
  const result = rank({}, { popularity: { 4: 5, 1: 3 } });
  assert.equal(result.strategy, 'popular');
  assert.equal(result.personalCount, 0);
  assert.deepEqual(ids(result).slice(0, 2), [4, 1]);
  assert.equal(result.items.length, 4);
  assert.equal(result.items[0].reason.code, 'popular');
  assert.equal(result.items[3].reason.code, 'discover');
});

test('TC02 tìm "quà sinh nhật": ưu tiên sản phẩm có lời chúc/thiệp/quà tặng theo nội dung thật', () => {
  const result = rank({ searches: [{ query: 'quà sinh nhật', at: daysAgo(1) }] });
  assert.equal(result.strategy, 'personalized');
  assert.equal(result.items[0].productId, 5, JSON.stringify(result.items));
  assert.match(result.items[0].reason.label, /quà sinh nhật/);
  const qr = rank({ searches: [{ query: 'mã QR', at: daysAgo(1) }] });
  assert.equal(qr.items[0].productId, 7);
  assert.equal(qr.items[0].reason.label, 'Vì bạn quan tâm đến các sản phẩm có mã QR');
  const plain = rank({ searches: [{ query: 'khung gỗ', at: daysAgo(1) }] });
  // SP4 và SP8 đều có "khung" + "Gỗ MDF" trong dữ liệu thật: cả hai đứng đầu, lý do nêu đúng từ khóa.
  assert.deepEqual(ids(plain).slice(0, 2).sort(), [4, 8]);
  assert.equal(plain.items[0].reason.label, 'Vì bạn đã tìm “khung gỗ”');
});

test('khớp dưới một nửa số từ (chỉ trùng "lời") không bị coi là liên quan tìm kiếm', () => {
  const result = rank({ searches: [{ query: 'thiệp lời chúc', at: daysAgo(1) }] });
  const vintage = result.items.find(item => item.productId === 2);
  assert.ok(!vintage || vintage.reason.code !== 'search', JSON.stringify(result.items));
});

test('TC03 xem nhiều lần: sản phẩm đã xem và sản phẩm tương đồng được đẩy lên; tín hiệu mới mạnh hơn cũ', () => {
  const result = rank({ views: [{ productId: 7, count: 4, lastAt: daysAgo(1) }] });
  assert.equal(result.items[0].productId, 7);
  assert.equal(result.items[0].reason.code, 'recently_viewed');
  const similar = result.items.find(item => item.productId === 1);
  assert.ok(similar, 'SP1 (cùng layout strip-3) xuất hiện nhờ tương đồng');
  const recent = rank({ views: [{ productId: 3, count: 1, lastAt: daysAgo(40) }, { productId: 6, count: 1, lastAt: daysAgo(1) }] });
  assert.ok(ids(recent).indexOf(6) < ids(recent).indexOf(3));
  const wish = rank({ wishlists: [{ productId: 3, count: 1, lastAt: daysAgo(2) }], views: [{ productId: 3, count: 1, lastAt: daysAgo(2) }] });
  assert.equal(wish.items.find(item => item.productId === 3).reason.code, 'wishlisted');
});

test('TC04 đã mua: hạ điểm chính sản phẩm đã mua, ưu tiên sản phẩm bổ trợ khác danh mục', () => {
  const result = rank({ purchases: [{ productId: 1, quantity: 1, paidAt: daysAgo(20) }] });
  assert.equal(result.strategy, 'personalized');
  assert.ok(!ids(result).slice(0, 3).includes(1), 'không lặp lại máy móc sản phẩm đã mua');
  const top = result.items[0];
  assert.notEqual(catalog.find(p => p.id === top.productId).category, 'photostrip', JSON.stringify(result.items));
  assert.equal(top.reason.code, 'complements_purchase');
  assert.match(top.reason.label, /Photostrip 1×3 – Hàn Quốc bạn đã mua/);
});

test('quan hệ sản phẩm: dùng "mua cùng" đã đủ ngưỡng và product_relations; không có dữ liệu vẫn chạy', () => {
  const together = rank({ purchases: [{ productId: 1, quantity: 1, paidAt: daysAgo(5) }] }, { coPurchase: [{ a: 1, b: 4, count: 3 }] });
  const frame = together.items.find(item => item.productId === 4);
  assert.ok(frame, JSON.stringify(together.items));
  const related = rank({ views: [{ productId: 5, count: 1, lastAt: daysAgo(1) }] }, { relations: [{ productId: 5, relatedProductId: 2, relationType: 'suggested', sortNo: 0 }] });
  assert.ok(ids(related).includes(2));
  assert.equal(rank({ views: [{ productId: 5, count: 1, lastAt: daysAgo(1) }] }, { relations: [], coPurchase: [] }).items.length, 4);
});

test('hai khách có hành vi khác nhau nhận danh sách khác nhau', () => {
  const qr = rank({ searches: [{ query: 'mã QR', at: daysAgo(1) }], views: [{ productId: 7, count: 2, lastAt: daysAgo(1) }] });
  const desk = rank({ searches: [{ query: 'khung để bàn', at: daysAgo(1) }], views: [{ productId: 6, count: 2, lastAt: daysAgo(1) }] });
  assert.notDeepEqual(ids(qr), ids(desk));
  assert.equal(ids(qr)[0], 7);
  assert.ok([4, 6].includes(ids(desk)[0]));
});

test('đa dạng, không trùng, không vượt limit; bỏ tín hiệu của sản phẩm không còn đủ điều kiện', () => {
  const result = rank({ views: [1, 2, 7].map(productId => ({ productId, count: 2, lastAt: daysAgo(1) })) }, {}, 4);
  assert.ok(result.items.filter(item => catalog.find(p => p.id === item.productId).category === 'photostrip').length <= 2);
  assert.equal(new Set(ids(result)).size, result.items.length);
  const hidden = rankRecommendations({ products: catalog.filter(p => p.id !== 7), signals: { views: [{ productId: 7, count: 9, lastAt: daysAgo(1) }] }, global: {}, limit: 8, now: NOW });
  assert.ok(!ids(hidden).includes(7));
  assert.equal(hidden.strategy, 'popular');
  assert.equal(rank({}, {}, 2).items.length, 2);
});

test('hồ sơ gộp sự kiện với product_views/cart_items/wishlist_items không đếm đôi', () => {
  const profile = buildProfile({
    events: { views: [{ productId: 4, count: 2, lastAt: daysAgo(3) }], carts: [], wishlists: [] },
    stored: { views: [{ productId: 4, count: 5, lastAt: daysAgo(1) }], carts: [{ productId: 6, count: 1, lastAt: daysAgo(2) }], wishlists: [{ productId: 3, count: 1, lastAt: daysAgo(4) }] },
    searches: [{ query: '  ', at: daysAgo(1) }, { query: 'khung', at: daysAgo(1) }], purchases: [],
  });
  assert.deepEqual(profile.views, [{ productId: 4, count: 5, lastAt: daysAgo(1) }]);
  assert.equal(profile.carts[0].productId, 6);
  assert.equal(profile.wishlists[0].productId, 3);
  assert.equal(profile.searches.length, 1);
});
