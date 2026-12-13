const validator = require('../../validators/auth/users-management.validator');
const model = require('../../models/auth/users-management.model');
// Quang: quản lý người dùng cho Admin. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function listManagedUsers(command) {
  const {page, limit, offset, q} = validator.listManagedUsers(command);
  const result = await model.listUsers({offset, limit, q});
  return {page, limit, total:result.total, total_all:result.total_all, users:result.users, current_user_id:command.user.id};
}
async function updateManagedUser(command) {
  const { AppError } = require('../../utils/app-error');
  const input = validator.updateManagedUser(command);
  const user = await model.updateStatus({...input, actorId:command.user.id});
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
  return user;
}
module.exports = { listManagedUsers, updateManagedUser };
