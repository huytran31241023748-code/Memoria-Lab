// Chuẩn hóa giá bán, giá bản in bổ sung và thông tin chiến dịch khuyến mãi cho sản phẩm.
const PRINT_COPY_PRODUCTS = new Set([1, 2, 3, 5, 7]);

// additionalCopyUnitPrice: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function additionalCopyUnitPrice(productId) {
  return PRINT_COPY_PRODUCTS.has(Number(productId)) ? 30000 : null;
}

// productPriceView: thực hiện bước nghiệp vụ/kiểm tra riêng của module.
function productPriceView(row) {
  const copyPrice = additionalCopyUnitPrice(row.product_id);
  const prices = {
    price: Number(row.sale_price ?? row.base_price),
    ...(copyPrice === null ? {} : { additionalCopyUnitPrice: copyPrice }),
  };
  if (row.campaign_id == null) return prices;
  return {
    ...prices,
    originalPrice: Number(row.base_price),
    promotion: { id: row.campaign_id, endsAt: row.promotion_ends_at },
  };
}

module.exports = { productPriceView, additionalCopyUnitPrice };
