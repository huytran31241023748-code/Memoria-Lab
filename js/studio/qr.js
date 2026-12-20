// Chỉ trả về vùng QR cố định khi sản phẩm và cấu hình cho phép dùng QR.
export function placeStudioQr(context) {
  if (context?.productId !== 7 || context?.config?.qr_zone?.enabled !== true
    || context.config.qr_zone.locked !== true) return null;
  return { ...context.config.qr_zone };
}
