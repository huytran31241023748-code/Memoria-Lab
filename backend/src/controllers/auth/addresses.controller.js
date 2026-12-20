const service = require("../../services/auth/addresses.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Danh sách và địa chỉ mới đều thuộc chủ phiên đăng nhập.
  listAddresses: createController(service.listAddresses),
  createAddress: createController(service.createAddress),
  // Khi sửa hoặc xóa, lớp nghiệp vụ đối chiếu thêm mã địa chỉ với người sở hữu.
  updateAddress: createController(service.updateAddress),
  deleteAddress: createController(service.deleteAddress),
};
