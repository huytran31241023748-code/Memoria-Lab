const { AppError } = require('../utils/app-error');
// Nhận vai trò bắt buộc từ cấu hình của từng đường dẫn.
function requireRole(role) {
  return (req, res, next) => {
    // Thiếu phiên trả 401, còn người đã đăng nhập nhưng sai vai trò nhận 403.
    if (!req.user) return next(new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.'));
    if (req.user.role !== role) return next(new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.'));
    next();
  };
}
module.exports = { requireRole };
