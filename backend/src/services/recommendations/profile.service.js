// Vũ Huy: dựng hồ sơ sở thích TẠM THỜI cho một lần gọi API (không lưu bảng profile).
// Gộp sự kiện recommendation_events với dữ liệu nghiệp vụ sẵn có của chính tài khoản
// (product_views, cart_items, wishlist_items). Cùng sản phẩm lấy số lần/thời điểm lớn nhất để không đếm đôi.
function mergeRows(...lists) {
  const merged = new Map();
  for (const row of lists.flat()) {
    const id = Number(row?.productId);
    if (!Number.isSafeInteger(id) || id < 1) continue;
    const at = row.lastAt ? new Date(row.lastAt) : null;
    const current = merged.get(id);
    if (!current) {
      merged.set(id, { productId: id, count: Number(row.count) || 1, lastAt: at });
      continue;
    }
    current.count = Math.max(current.count, Number(row.count) || 1);
    if (at && (!current.lastAt || at > current.lastAt)) current.lastAt = at;
  }
  return [...merged.values()];
}

const EMPTY_PROFILE = Object.freeze({ views: [], carts: [], wishlists: [], searches: [], purchases: [] });

function buildProfile(raw) {
  if (!raw) return EMPTY_PROFILE;
  const events = raw.events || {};
  const stored = raw.stored || {};
  return {
    views: mergeRows(events.views || [], stored.views || []),
    carts: mergeRows(events.carts || [], stored.carts || []),
    wishlists: mergeRows(events.wishlists || [], stored.wishlists || []),
    searches: (raw.searches || []).filter(row => typeof row.query === 'string' && row.query.trim()),
    purchases: raw.purchases || [],
  };
}

function summarize(profile) {
  return {
    searches: profile.searches.length,
    views: profile.views.length,
    carts: profile.carts.length,
    wishlists: profile.wishlists.length,
    purchases: profile.purchases.length,
  };
}

module.exports = { buildProfile, summarize, mergeRows, EMPTY_PROFILE };
