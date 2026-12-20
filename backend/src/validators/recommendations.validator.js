// Vũ Huy: kiểm tra đầu vào API đề xuất. Không nhận user_id/visitor từ client.
const { AppError } = require('../utils/app-error');
const { normalizeText } = require('../services/recommendations/text');

const EVENT_TYPES = new Set(['view', 'search', 'cart_add', 'wishlist_add']);

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function homeQuery(query = {}) {
  if (query.limit === undefined || query.limit === '') return { limit: 4 };
  if (!/^\d{1,2}$/.test(String(query.limit))) invalid('limit không hợp lệ.');
  const limit = Number(query.limit);
  if (limit < 1 || limit > 12) invalid('limit phải từ 1 đến 12.');
  return { limit };
}

function productId(value, required) {
  if (value === undefined || value === null || value === '') {
    if (required) invalid('Mã sản phẩm không hợp lệ.');
    return null;
  }
  const id = typeof value === 'number' ? value : (/^\d{1,10}$/.test(String(value)) ? Number(value) : NaN);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) invalid('Mã sản phẩm không hợp lệ.');
  return id;
}

function eventBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid('Dữ liệu sự kiện không hợp lệ.');
  const type = body.eventType;
  if (!EVENT_TYPES.has(type)) invalid('Loại sự kiện không hợp lệ.');
  if (type === 'search') {
    if (typeof body.searchTerm !== 'string') invalid('Từ khóa không hợp lệ.');
    const searchTerm = body.searchTerm.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (searchTerm.length < 2 || normalizeText(searchTerm).length < 2) invalid('Từ khóa quá ngắn.');
    return { type, searchTerm, productId: productId(body.productId, false) };
  }
  return { type, productId: productId(body.productId, true), searchTerm: null };
}

module.exports = { homeQuery, eventBody, EVENT_TYPES };
