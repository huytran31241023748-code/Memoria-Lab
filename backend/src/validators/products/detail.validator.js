
const { AppError } = require("../../utils/app-error");

function getProduct(input = {}) {
  const rawId = input.params?.productId;

  if (
    rawId === undefined ||
    rawId === null ||
    !/^[1-9]\d*$/.test(String(rawId))
  ) {
    throw new AppError(
      400,
      "INVALID_PRODUCT_ID",
      "Mã sản phẩm không hợp lệ.",
    );
  }

  const productId = Number(rawId);

  if (!Number.isSafeInteger(productId)) {
    throw new AppError(
      400,
      "INVALID_PRODUCT_ID",
      "Mã sản phẩm không hợp lệ.",
    );
  }

  return { productId };
}

module.exports = { getProduct };
