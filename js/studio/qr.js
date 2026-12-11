export function placeStudioQr(context, qrUrl = null) {
  if (Number(context?.productId) !== 7 || context?.config?.qr_zone?.enabled !== true
    || context.config.qr_zone.locked !== true) return null;
  return {
    ...context.config.qr_zone,
    ...(typeof qrUrl === "string" && qrUrl.trim() ? { qrUrl: qrUrl.trim() } : {}),
  };
}

export function createStudioQrPlacement(context, qrUrl) {
  return placeStudioQr(context, qrUrl);
}
