// Vũ Huy: HTTP cho đề xuất sản phẩm. Kết quả cá nhân hóa nên không cho cache dùng chung.
const service = require('../services/recommendations.service');
const { ensureVisitor } = require('../utils/recommendations/visitor-cookie');

function privateResponse(res) {
  res.set('Cache-Control', 'private, no-store');
  res.set('Vary', 'Cookie');
}

async function getRecommendations(req, res) {
  privateResponse(res);
  const visitor = ensureVisitor(req, res);
  const data = await service.getRecommendations({ user: req.user, query: req.query, visitorHash: visitor.isNew ? null : visitor.hash });
  res.json({ success: true, data });
}

async function recordRecommendationEvent(req, res) {
  privateResponse(res);
  const visitor = ensureVisitor(req, res);
  const data = await service.recordEvent({ user: req.user, body: req.body, visitorHash: visitor.hash });
  res.status(202).json({ success: true, data });
}

module.exports = { getRecommendations, recordRecommendationEvent };
