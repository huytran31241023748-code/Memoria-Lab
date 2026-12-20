const service = require("../../services/cart/items.service");
const { createController } = require("../../utils/create-controller");
// Tiếp nhận các thao tác thêm, cập nhật, xóa sản phẩm và hợp nhất giỏ khách vào giỏ tài khoản.
module.exports = {
  addCartItem: createController(service.addCartItem),
  updateCartItem: createController(service.updateCartItem),
  removeCartItem: createController(service.removeCartItem),
  mergeGuestCart: createController(service.mergeGuestCart),
};
