
const { getProduct: validateGetProduct } = require("../../validators/products/detail.validator");
const productModel = require("../../models/products/product.model");

async function getProduct(command) {
  const { productId } = validateGetProduct(command);

  return productModel.findProductById({ productId });
}

module.exports = { getProduct };
