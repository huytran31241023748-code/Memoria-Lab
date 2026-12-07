const { AppError } = require('../utils/app-error');
// req.user chỉ được gắn bởi bộ xác thực phía server sẽ được Quang triển khai.
// Không đọc danh tính từ body/query/header tự khai hoặc localStorage.
function requireAuth(req, res, next) {
  if (!req.user) return next(new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.'));
  next();
}
module.exports = { requireAuth };
