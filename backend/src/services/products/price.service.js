function productPriceView(row) {
  const price = Number(row.sale_price ?? row.base_price);
  if (row.campaign_id == null) return { price };
  return {
    price,
    originalPrice: Number(row.base_price),
    promotion: { id: row.campaign_id, endsAt: row.promotion_ends_at },
  };
}

module.exports = { productPriceView };
