const service = require("../../services/auth/users-management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Trả danh sách đã tìm kiếm và phân trang theo quyền quản trị.
  listManagedUsers: createController(service.listManagedUsers),
  // Đổi trạng thái tài khoản đích sau khi kiểm tra quyền của người thao tác.
  updateManagedUser: createController(service.updateManagedUser),
};
