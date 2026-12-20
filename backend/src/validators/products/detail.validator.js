// Kiểm tra productId là số nguyên dương an toàn trước khi service truy vấn chi tiết.

const { AppError } = require("../../utils/app-error");

// getProduct: kiểm tra productId dương và nằm trong miền số nguyên an toàn.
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
