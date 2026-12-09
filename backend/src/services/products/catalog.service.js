
const { listProducts: validateListProducts } = require("../../validators/products/catalog.validator");
const productModel = require("../../models/products/product.model");

async function listProducts(command) {
  const filters = validateListProducts(command);

  return productModel.findProducts(filters);
}

module.exports = { listProducts };
