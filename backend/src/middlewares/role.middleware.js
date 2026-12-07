const { AppError } = require('../utils/app-error');
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.'));
    if (req.user.role !== role) return next(new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.'));
    next();
  };
}
module.exports = { requireRole };
