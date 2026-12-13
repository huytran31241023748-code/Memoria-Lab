const { AppError } = require("../../utils/app-error");
// Quang: kiểm tra quyền Admin, phân trang/từ khóa và trạng thái tài khoản.
function listManagedUsers(input) {
  if (!input?.user) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập.');
  if (input.user.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Chỉ Admin được xem người dùng.');
  const parse = (value, fallback) => value === undefined || value === '' ? fallback : (/^\d+$/.test(String(value)) ? Number(value) : NaN);
  const page = parse(input.query?.page, 1), limit = parse(input.query?.limit, 20);
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50 || !Number.isSafeInteger(offset) || offset > 2147483647) {
    throw new AppError(400, 'USERS_PAGINATION_INVALID', 'Trang hoặc số người dùng không hợp lệ.');
  }
  const rawQ = input.query?.q ?? '';
  if (typeof rawQ !== 'string' || rawQ.length > 200) throw new AppError(400, 'USERS_SEARCH_INVALID', 'Từ khóa phải là chuỗi không quá 200 ký tự.');
  return {page, limit, offset, q:rawQ.trim()};
}
function updateManagedUser(input) {
  if (!input?.user) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập.');
  if (input.user.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Chỉ Admin được quản lý người dùng.');
  const raw = input.params?.userId;
  const userId = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(userId) || userId < 1 || userId > 2147483647) throw new AppError(400, 'USER_ID_INVALID', 'Mã tài khoản không hợp lệ.');
  if (!input.body || Object.keys(input.body).length !== 1 || !['active', 'locked'].includes(input.body.status)) throw new AppError(400, 'USER_STATUS_INVALID', 'Trạng thái tài khoản không hợp lệ.');
  if (input.body.status === 'locked' && userId === input.user.id) throw new AppError(409, 'ADMIN_SELF_LOCK', 'Bạn không thể tự khóa tài khoản đang đăng nhập.');
  return {userId, status:input.body.status};
}
module.exports = { listManagedUsers, updateManagedUser };
