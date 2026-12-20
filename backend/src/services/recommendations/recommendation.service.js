// Vũ Huy: điều phối GET /api/recommendations — hồ sơ khách, chấm điểm, ghép dữ liệu sản phẩm thật, chọn tiêu đề.
const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/recommendations.validator');
const { rankRecommendations } = require('./recommendation-score.service');
const { buildProfile, summarize, EMPTY_PROFILE } = require('./profile.service');
const { createEventService, customerId, unavailable } = require('./event.service');

const GLOBAL_CACHE_MS = 5 * 60 * 1000;
const QUERY_TIMEOUT_MS = 4000;

// Tiêu đề theo ba trạng thái; chỉ chọn "mua hàng" khi kết quả thật sự dựa trên đơn đã thanh toán.
const COPY = Object.freeze({
  new: { title: 'Khám phá những món quà dành cho bạn', description: 'Những sản phẩm được nhiều khách Memoria Lab lựa chọn gần đây.' },
  interest: { title: 'Dựa trên những gì bạn quan tâm', description: 'Những sản phẩm được lựa chọn dựa trên điều bạn quan tâm.' },
  purchase: { title: 'Gợi ý tiếp theo dành cho bạn', description: 'Những món có thể đi cùng các sản phẩm bạn đã mua.' },
});
const PURCHASE_REASONS = new Set(['complements_purchase', 'same_line_purchase', 'buy_again']);

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('RECOMMENDATION_TIMEOUT')), ms); }),
  ]).finally(() => clearTimeout(timer));
}

function createRecommendationService({
  model = require('../../models/recommendations.model'),
  listCatalog = () => require('../products/catalog.service').listProducts({ query: {} }),
  now = () => Date.now(),
  timeoutMs = QUERY_TIMEOUT_MS,
} = {}) {
  let globalCache = null;
  const events = createEventService({ model, now });

  async function globalStats() {
    if (globalCache && now() - globalCache.at < GLOBAL_CACHE_MS) return globalCache.value;
    const value = await model.loadGlobalStats();
    globalCache = { at: now(), value };
    return value;
  }

  async function getRecommendations({ user, query, visitorHash }) {
    const { limit } = validator.homeQuery(query);
    const actor = { userId: customerId(user), visitorHash: visitorHash || null };
    let catalog; let features; let raw; let global;
    try {
      [catalog, features, raw, global] = await withTimeout(Promise.all([
        listCatalog(),
        model.loadProductFeatures(),
        actor.userId || actor.visitorHash ? model.loadSignals(actor) : null,
        globalStats(),
      ]), timeoutMs);
    } catch (error) {
      if (error instanceof AppError && error.status < 500) throw error;
      throw unavailable();
    }
    // Chỉ sản phẩm đủ điều kiện (đang bán, chưa gỡ, danh mục hoạt động) mới được chấm điểm.
    const products = catalog.filter(product => features.has(Number(product.id)))
      .map(product => ({ ...product, features: features.get(Number(product.id)) }));
    const profile = raw ? buildProfile(raw) : EMPTY_PROFILE;
    const ranking = rankRecommendations({ products, signals: profile, global, limit, now: now() });
    const byId = new Map(catalog.map(product => [Number(product.id), product]));
    const personalized = ranking.strategy === 'personalized';
    const fromPurchase = personalized && ranking.items.slice(0, ranking.personalCount).some(item => PURCHASE_REASONS.has(item.reason.code));
    const state = !personalized ? 'new' : fromPurchase ? 'purchase' : 'interest';
    return {
      strategy: ranking.strategy,
      personalized,
      state,
      ...COPY[state],
      basedOn: summarize(profile),
      items: ranking.items.map(item => {
        const product = byId.get(item.productId);
        return {
          productId: item.productId,
          name: product.name,
          price: product.price,
          image: product.image,
          detailUrl: `product-detail.html?id=${item.productId}`,
          reason: item.reason.label,
          reasonCode: item.reason.code,
          product,
        };
      }),
    };
  }

  return { getRecommendations, recordEvent: events.recordEvent };
}

module.exports = { createRecommendationService, withTimeout, COPY };
