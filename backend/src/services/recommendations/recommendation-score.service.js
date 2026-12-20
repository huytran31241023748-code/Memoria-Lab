// Vũ Huy: bộ chấm điểm Hybrid Recommendation (theo quy tắc, KHÔNG phải machine learning).
// Hàm thuần: không đọc DB/req để kiểm thử độc lập. Mọi điểm suy ra từ lịch sử của chính khách
// và thuộc tính sản phẩm thật (danh mục, layout, số ảnh, QR, giá, phong cách/chất liệu/kích thước).
//
// Điểm = 30% tìm kiếm + 25% hành vi xem/quan tâm + 25% lịch sử mua + 10% tương đồng hồ sơ + 10% quan hệ sản phẩm
// (+ 5% phổ biến chỉ để phá hòa). Mỗi thành phần chuẩn hóa về [0, 1]; hành vi cũ giảm dần theo bán rã.
const { normalizeText, tokenize, collectStrings, detectIntents } = require('./text');

const DAY_MS = 24 * 60 * 60 * 1000;
const HALF_LIFE_DAYS = Object.freeze({ search: 14, view: 14, cart: 21, wishlist: 30, purchase: 90 });
const WEIGHTS = Object.freeze({
  search: 0.30,
  view: 0.25,
  purchase: 0.25,
  similarity: 0.10,
  relation: 0.10,
  popularity: 0.05,
  purchasedPenalty: 0.35,
});
// Tương tác cùng sản phẩm: thêm giỏ/yêu thích thể hiện ý định mạnh hơn xem.
const INTEREST = Object.freeze({ view: 1, cart: 1.5, wishlist: 1.5 });
// Hạt giống cho quan hệ sản phẩm: đã mua mạnh nhất, đã xem yếu nhất.
const SEED_FACTOR = Object.freeze({ purchase: 1, cart: 0.8, wishlist: 0.7, view: 0.5 });
const FEATURE_WEIGHTS = Object.freeze({ cat: 1, qr: 1, layout: 0.6, photos: 0.5, price: 0.4, attr: 0.4 });
const PERSONAL_THRESHOLD = 0.03;
const MIN_SEARCH_MATCH = 0.5;
const MAX_PER_CATEGORY = 2;

function decay(at, now, halfLifeDays) {
  const time = at instanceof Date ? at.getTime() : new Date(at).getTime();
  if (!Number.isFinite(time)) return 0;
  return 0.5 ** (Math.max(0, (now - time) / DAY_MS) / halfLifeDays);
}

const saturate = value => 1 - Math.exp(-Math.max(0, value));
const countBoost = count => 1 + Math.log2(Math.max(1, Number(count) || 1));

function add(map, key, value) {
  if (value > 0) map.set(key, (map.get(key) || 0) + value);
}

function keepMax(map, key, value, source) {
  if (value > 0 && value > (map.get(key)?.value || 0)) map.set(key, { value, ...source });
}

// Vector đặc trưng thưa của một sản phẩm, có trọng số theo nhóm.
function featureVector(product) {
  const vector = new Map();
  const put = (key, weight) => vector.set(key, Math.max(vector.get(key) || 0, weight));
  if (product.category) put('cat:' + product.category, FEATURE_WEIGHTS.cat);
  const features = product.features || {};
  if (features.hasQr) put('qr:1', FEATURE_WEIGHTS.qr);
  for (const layout of features.layouts || []) put('layout:' + String(layout).split('-')[0], FEATURE_WEIGHTS.layout);
  const photos = Number(features.maxPhotos) || 0;
  if (photos) put('photos:' + (photos <= 1 ? '1' : photos <= 3 ? '2-3' : '4+'), FEATURE_WEIGHTS.photos);
  const price = Number(product.price) || Number(features.basePrice) || 0;
  if (price) put('price:' + (price < 100000 ? 'low' : price <= 160000 ? 'mid' : 'high'), FEATURE_WEIGHTS.price);
  const attrs = product.filterAttributes || {};
  for (const group of ['styles', 'materials', 'sizes']) {
    for (const value of Array.isArray(attrs[group]) ? attrs[group] : []) put(`attr:${group}:${normalizeText(value)}`, FEATURE_WEIGHTS.attr);
  }
  return vector;
}

function cosine(left, right) {
  let dot = 0; let l2 = 0; let r2 = 0;
  for (const [key, value] of left) { l2 += value * value; if (right.has(key)) dot += value * right.get(key); }
  for (const value of right.values()) r2 += value * value;
  return l2 && r2 ? dot / Math.sqrt(l2 * r2) : 0;
}

function productText(product) {
  return ' ' + normalizeText([product.name, product.categoryName, product.category, product.description,
    ...collectStrings(product.specs), ...collectStrings(product.filterAttributes)].join(' ')) + ' ';
}

function lexicalMatch(tokens, text, nameText) {
  if (!tokens.length) return 0;
  const matched = tokens.filter(token => text.includes(' ' + token + ' ')).length;
  // Khớp dưới một nửa số từ (ví dụ chỉ trùng "lời") là ngẫu nhiên, không tính là liên quan.
  if (!matched || matched / tokens.length < MIN_SEARCH_MATCH) return 0;
  return Math.min(1, matched / tokens.length + (nameText.includes(tokens.join(' ')) ? 0.25 : 0));
}

// Ý định quà tặng: so cụm từ liên quan và đặc trưng thành phần với dữ liệu thật của sản phẩm.
function intentMatch(intents, text, vector) {
  let best = { value: 0, intent: null };
  for (const intent of intents) {
    let value = 0;
    if ((intent.features || []).some(key => vector.has(key))) value = 1;
    const hits = intent.terms.filter(term => text.includes(' ' + term + ' ')).length;
    if (hits) value = Math.max(value, Math.min(0.9, 0.5 + 0.15 * (hits - 1)));
    if (value > best.value) best = { value, intent };
  }
  return best;
}

/**
 * @param {object} input
 * @param {Array} input.products  sản phẩm đủ điều kiện bán: {id,name,category,categoryName,description,specs,
 *                                filterAttributes,price,features:{hasQr,layouts,minPhotos,maxPhotos,basePrice}}
 * @param {object} input.signals  hồ sơ của CHÍNH khách: {views|carts|wishlists:[{productId,count,lastAt}],
 *                                searches:[{query,at}], purchases:[{productId,quantity,paidAt}]}
 * @param {object} input.global   {popularity:{[id]:qty}, viewCounts:{[id]:n}, coPurchase:[{a,b,count}] (đã qua ngưỡng),
 *                                relations:[{productId,relatedProductId,relationType,sortNo}]}
 */
function rankRecommendations({ products = [], signals = {}, global = {}, limit = 4, now = Date.now() }) {
  const byId = new Map(products.map(product => [Number(product.id), product]));
  const valid = rows => (rows || []).filter(row => byId.has(Number(row.productId)));
  const views = valid(signals.views);
  const carts = valid(signals.carts);
  const wishlists = valid(signals.wishlists);
  const purchases = valid(signals.purchases);
  const searches = (signals.searches || [])
    .map(row => ({ query: String(row.query || '').trim(), tokens: tokenize(row.query), intents: detectIntents(row.query), weight: decay(row.at, now, HALF_LIFE_DAYS.search) }))
    .filter(row => (row.tokens.length || row.intents.length) && row.weight > 0);
  const vectors = new Map(products.map(product => [Number(product.id), featureVector(product)]));

  // Mức quan tâm trực tiếp theo sản phẩm (xem/giỏ/yêu thích) và theo đơn đã mua.
  const interestRaw = new Map();
  const interestKind = new Map();
  const note = (rows, kind, halfLife, useCount) => {
    for (const row of rows) {
      const id = Number(row.productId);
      const value = INTEREST[kind] * decay(row.lastAt, now, halfLife) * (useCount ? countBoost(row.count) : 1);
      add(interestRaw, id, value);
      // Lý do hiển thị: ưu tiên hành vi mạnh nhất (yêu thích > giỏ > xem).
      const rank = { view: 1, cart: 2, wishlist: 3 }[kind];
      if (rank > (interestKind.get(id)?.rank || 0)) interestKind.set(id, { kind, rank });
    }
  };
  note(views, 'view', HALF_LIFE_DAYS.view, true);
  note(carts, 'cart', HALF_LIFE_DAYS.cart, true);
  note(wishlists, 'wishlist', HALF_LIFE_DAYS.wishlist, false);
  const interest = new Map([...interestRaw].map(([id, value]) => [id, saturate(value)]));
  const purchaseWeight = new Map();
  for (const row of purchases) {
    add(purchaseWeight, Number(row.productId), Math.min(1, decay(row.paidAt, now, HALF_LIFE_DAYS.purchase) * Math.sqrt(Math.max(1, Number(row.quantity) || 1))));
  }

  // A. Search relevance: từ khóa thật + ý định quà tặng.
  const search = new Map();
  for (const product of products) {
    const id = Number(product.id);
    const text = productText(product);
    const nameText = normalizeText(product.name);
    let total = 0; let best = { value: 0 };
    for (const row of searches) {
      const lexical = lexicalMatch(row.tokens, text, nameText);
      const intent = intentMatch(row.intents, text, vectors.get(id));
      const value = Math.max(lexical, intent.value) * row.weight;
      total += value;
      if (value > best.value) best = { value, query: row.query, intent: intent.intent && intent.value >= lexical ? intent.intent : null };
    }
    if (total > 0) search.set(id, { value: Math.min(1, total), query: best.query, intent: best.intent });
  }

  // B. View behavior: chính sản phẩm đã quan tâm, hoặc giống sản phẩm đã quan tâm (tương đồng thuộc tính).
  const view = new Map();
  for (const product of products) {
    const id = Number(product.id);
    if (interest.has(id)) keepMax(view, id, interest.get(id), { direct: true, kind: interestKind.get(id).kind });
    for (const [otherId, level] of interest) {
      if (otherId === id) continue;
      keepMax(view, id, 0.7 * level * cosine(vectors.get(id), vectors.get(otherId)), { direct: false, sourceId: otherId });
    }
  }

  // C. Purchase behavior: ưu tiên sản phẩm bổ trợ (khác danh mục nhưng hợp đặc trưng) cho sản phẩm đã mua.
  const purchase = new Map();
  for (const product of products) {
    const id = Number(product.id);
    for (const [boughtId, weight] of purchaseWeight) {
      if (boughtId === id) continue;
      const similarity = cosine(vectors.get(id), vectors.get(boughtId));
      const complement = product.category !== byId.get(boughtId).category;
      const value = weight * (complement ? 0.45 + 0.55 * similarity : 0.6 * similarity);
      keepMax(purchase, id, value, { sourceId: boughtId, complement });
    }
  }

  // D. Product similarity: cosine giữa sản phẩm và hồ sơ đặc trưng (không tính đóng góp của chính nó).
  const contributions = new Map();
  for (const [id, level] of interest) add(contributions, id, level);
  for (const [id, weight] of purchaseWeight) add(contributions, id, weight);
  for (const [id, entry] of search) add(contributions, id, 0.75 * entry.value);
  const similarity = new Map();
  if (contributions.size) {
    for (const product of products) {
      const id = Number(product.id);
      const profile = new Map();
      for (const [otherId, weight] of contributions) {
        if (otherId === id) continue;
        for (const [key, value] of vectors.get(otherId)) profile.set(key, (profile.get(key) || 0) + weight * value);
      }
      const value = cosine(vectors.get(id), profile);
      if (value > 0) {
        const shared = [...vectors.get(id).keys()].filter(key => profile.has(key));
        similarity.set(id, { value, qr: shared.includes('qr:1'), category: shared.includes('cat:' + product.category) });
      }
    }
  }

  // E. Product relationship: product_relations (nếu có) và "mua cùng" đã đạt ngưỡng số khách độc lập.
  const seeds = new Map();
  for (const [id, weight] of purchaseWeight) keepMax(seeds, id, weight * SEED_FACTOR.purchase, {});
  for (const [id, level] of interest) keepMax(seeds, id, level * SEED_FACTOR[interestKind.get(id).kind], {});
  const links = [];
  for (const row of global.relations || []) {
    links.push({ from: Number(row.productId), to: Number(row.relatedProductId), strength: Math.max(0.5, 1 - 0.1 * (Number(row.sortNo) || 0)), type: 'related' });
  }
  const maxPair = Math.max(0, ...(global.coPurchase || []).map(row => Number(row.count) || 0));
  for (const { a, b, count } of global.coPurchase || []) {
    const strength = maxPair ? (Number(count) || 0) / maxPair : 0;
    links.push({ from: Number(a), to: Number(b), strength, type: 'bought_together' }, { from: Number(b), to: Number(a), strength, type: 'bought_together' });
  }
  const relation = new Map();
  for (const link of links) {
    if (link.from === link.to || !byId.has(link.to) || !seeds.has(link.from)) continue;
    keepMax(relation, link.to, seeds.get(link.from).value * link.strength, { sourceId: link.from, type: link.type });
  }

  // Phổ biến (đơn đã thanh toán 90 ngày + lượt xem 30 ngày) chỉ để phá hòa và dự phòng.
  const popularityRaw = new Map(products.map(product => {
    const id = Number(product.id);
    return [id, (Number(global.popularity?.[id]) || 0) * 3 + (Number(global.viewCounts?.[id]) || 0) * 0.2];
  }));
  const maxPopular = Math.max(0, ...popularityRaw.values());

  const hasSignals = views.length + carts.length + wishlists.length + purchases.length + searches.length > 0;
  const scored = products.map(product => {
    const id = Number(product.id);
    const parts = {
      search: WEIGHTS.search * (search.get(id)?.value || 0),
      view: WEIGHTS.view * (view.get(id)?.value || 0),
      purchase: WEIGHTS.purchase * (purchase.get(id)?.value || 0),
      similarity: WEIGHTS.similarity * (similarity.get(id)?.value || 0),
      relation: WEIGHTS.relation * Math.min(1, relation.get(id)?.value || 0),
    };
    const purchased = purchaseWeight.has(id);
    const factor = purchased ? WEIGHTS.purchasedPenalty : 1;
    const personal = Object.values(parts).reduce((sum, value) => sum + value, 0) * factor;
    const popular = maxPopular ? popularityRaw.get(id) / maxPopular : 0;
    return { product, id, parts, personal, popular, purchased, score: personal + WEIGHTS.popularity * popular * factor };
  });

  const byPopularity = (left, right) => right.popular - left.popular || left.id - right.id;
  const personalized = hasSignals
    ? scored.filter(item => item.personal > PERSONAL_THRESHOLD).sort((left, right) => right.score - left.score || byPopularity(left, right))
    : [];

  // Đa dạng: tối đa MAX_PER_CATEGORY sản phẩm mỗi danh mục ở lượt đầu; còn thiếu mới nới.
  const picked = [];
  const perCategory = new Map();
  for (const item of personalized) {
    if (picked.length >= limit) break;
    if ((perCategory.get(item.product.category) || 0) >= MAX_PER_CATEGORY) continue;
    picked.push(item);
    perCategory.set(item.product.category, (perCategory.get(item.product.category) || 0) + 1);
  }
  for (const item of personalized) {
    if (picked.length >= limit) break;
    if (!picked.includes(item)) picked.push(item);
  }
  const personalCount = picked.length;
  // Dự phòng: bù bằng sản phẩm phổ biến, sản phẩm đã mua xếp cuối.
  const backups = scored.filter(item => !picked.includes(item))
    .sort((left, right) => Number(left.purchased) - Number(right.purchased) || byPopularity(left, right));
  for (const item of backups) {
    if (picked.length >= limit) break;
    picked.push(item);
  }

  const context = { search, view, purchase, similarity, relation, byId };
  return {
    strategy: personalCount > 0 ? 'personalized' : 'popular',
    personalCount,
    items: picked.map((item, index) => ({
      productId: item.id,
      score: Math.round(item.score * 1000) / 1000,
      reason: index < personalCount ? explain(item, context) : popularReason(item),
    })),
  };
}

function popularReason(item) {
  return item.popular > 0
    ? { code: 'popular', label: 'Được nhiều khách chọn mua gần đây' }
    : { code: 'discover', label: 'Gợi ý để bạn khám phá' };
}

// Lý do lấy từ thành phần điểm lớn nhất; luôn tương ứng tín hiệu thật đã tạo ra điểm đó.
function explain(item, { search, view, purchase, similarity, relation, byId }) {
  const nameOf = id => byId.get(id)?.name || 'sản phẩm';
  if (item.purchased && item.parts.view === 0 && item.parts.search === 0) {
    return { code: 'buy_again', label: 'Bạn đã mua – có thể đặt thêm' };
  }
  const [code] = Object.entries(item.parts).sort((left, right) => right[1] - left[1])[0];
  if (code === 'search') {
    const entry = search.get(item.id);
    if (entry.intent?.features?.includes('qr:1')) return { code: 'search_intent', label: 'Vì bạn quan tâm đến các sản phẩm có mã QR' };
    if (entry.intent) return { code: 'search_intent', label: `Hợp với nhu cầu “${entry.intent.label}” bạn đã tìm` };
    return { code: 'search', label: `Vì bạn đã tìm “${entry.query}”` };
  }
  if (code === 'view') {
    const entry = view.get(item.id);
    if (entry.direct && entry.kind === 'wishlist') return { code: 'wishlisted', label: 'Bạn đã lưu vào yêu thích' };
    if (entry.direct && entry.kind === 'cart') return { code: 'added_to_cart', label: 'Bạn đã thêm vào giỏ hàng' };
    if (entry.direct) return { code: 'recently_viewed', label: 'Bạn đã xem gần đây' };
    return { code: 'similar_viewed', label: `Tương tự ${nameOf(entry.sourceId)} bạn đã quan tâm` };
  }
  if (code === 'purchase') {
    const entry = purchase.get(item.id);
    return entry.complement
      ? { code: 'complements_purchase', label: `Có thể kết hợp với ${nameOf(entry.sourceId)} bạn đã mua` }
      : { code: 'same_line_purchase', label: `Cùng dòng với ${nameOf(entry.sourceId)} bạn đã mua` };
  }
  if (code === 'relation') {
    const entry = relation.get(item.id);
    return entry.type === 'bought_together'
      ? { code: 'bought_together', label: `Thường được mua cùng ${nameOf(entry.sourceId)}` }
      : { code: 'related', label: `Đi kèm phù hợp với ${nameOf(entry.sourceId)}` };
  }
  const entry = similarity.get(item.id) || {};
  if (entry.qr && item.product.features?.hasQr) return { code: 'similar_qr', label: 'Vì bạn quan tâm đến các sản phẩm có mã QR' };
  if (entry.category) return { code: 'category', label: `Phù hợp với dòng ${item.product.categoryName || item.product.category} bạn đã chọn` };
  return { code: 'similar_style', label: 'Cùng đặc điểm với sản phẩm bạn quan tâm' };
}

module.exports = { rankRecommendations, featureVector, cosine, decay, HALF_LIFE_DAYS, WEIGHTS };
