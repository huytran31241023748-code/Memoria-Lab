// Kiểm tra sticker và khả năng canvas trước khi thêm lớp sticker vào thiết kế.
export function addStudioSticker(context) {
  if (typeof context?.sticker !== "string" || typeof context.canvas?.addSticker !== "function") {
    throw new TypeError("Sticker Studio không hợp lệ.");
  }
  return context.canvas.addSticker(context.sticker);
}
