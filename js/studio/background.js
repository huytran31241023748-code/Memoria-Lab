export function setStudioBackground(context) {
  const color = String(context?.color || "");
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new TypeError("Màu nền không hợp lệ.");
  return context.canvas.setBackground(color);
}
