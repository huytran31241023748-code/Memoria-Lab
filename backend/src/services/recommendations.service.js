// Điểm nối tương thích cho đề xuất sản phẩm (Vũ Huy). Sửa phần xử lý ở src/services/recommendations/.
const { createRecommendationService } = require('./recommendations/recommendation.service');

module.exports = { createRecommendationService, ...createRecommendationService() };
