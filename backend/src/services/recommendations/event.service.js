// Vũ Huy: ghi nhận hành vi view/search/cart_add/wishlist_add.
// Danh tính chỉ lấy từ phiên server (customer) hoặc hash cookie khách; không nhận user_id/visitor từ client.
const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/recommendations.validator');

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_EVENTS = 40;

function unavailable() {
  return new AppError(503, 'RECOMMENDATION_UNAVAILABLE', 'Chưa tải được gợi ý sản phẩm. Vui lòng thử lại sau.');
}

// Chỉ cá nhân hóa theo tài khoản khi phiên server xác nhận role customer (Admin không bị ghi vào tài khoản).
function customerId(user) {
  if (user?.role !== 'customer') return null;
  const id = Number(user.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function createEventService({ model, now = () => Date.now() }) {
  const rate = new Map();

  // Giới hạn theo người gửi trong bộ nhớ tiến trình (đủ cho một máy chủ; nhiều máy chủ cần kho dùng chung).
  function checkRate(key) {
    const current = now();
    const entry = rate.get(key);
    if (!entry || current - entry.start >= RATE_WINDOW_MS) {
      rate.set(key, { start: current, count: 1 });
      if (rate.size > 5000) {
        for (const [oldKey, value] of rate) if (current - value.start >= RATE_WINDOW_MS) rate.delete(oldKey);
      }
      return;
    }
    entry.count += 1;
    if (entry.count > RATE_MAX_EVENTS) {
      const error = new AppError(429, 'RECOMMENDATION_RATE_LIMITED', 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.');
      error.retryAfter = Math.max(1, Math.ceil((entry.start + RATE_WINDOW_MS - current) / 1000));
      throw error;
    }
  }

  async function recordEvent({ user, body, visitorHash }) {
    const event = validator.eventBody(body);
    const userId = customerId(user);
    if (!userId && !visitorHash) throw new AppError(400, 'VISITOR_REQUIRED', 'Không xác định được phiên truy cập.');
    checkRate(userId ? 'user:' + userId : 'visitor:' + visitorHash.toString('hex'));
    try {
      return { recorded: await model.insertEvent({ ...event, userId, visitorHash: visitorHash || null }) };
    } catch (error) {
      if (error instanceof AppError && error.status < 500) throw error;
      throw unavailable();
    }
  }

  return { recordEvent };
}

module.exports = { createEventService, customerId, unavailable, RATE_MAX_EVENTS, RATE_WINDOW_MS };
