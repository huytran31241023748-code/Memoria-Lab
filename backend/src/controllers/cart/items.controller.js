const service = require("../../services/cart/items.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  addCartItem: createController(service.addCartItem),
  updateCartItem: createController(service.updateCartItem),
  removeCartItem: createController(service.removeCartItem),
  mergeGuestCart: createController(service.mergeGuestCart),
};
