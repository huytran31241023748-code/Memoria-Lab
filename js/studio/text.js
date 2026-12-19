// Chuẩn hóa vùng chữ và kiểm tra nội dung, độ dài, cỡ chữ cùng màu trước khi thêm.
export function editStudioText(context) {
  const content = String(context.content ?? "");
  const zone = context.zone === "caption" ? "caption" : "free";
  const maximum = zone === "caption" ? 60 : 300;
  if (!content.trim()) throw new TypeError("Vui lòng nhập nội dung chữ.");
  if (Array.from(content).length > maximum) throw new RangeError(`Nội dung tối đa ${maximum} ký tự.`);
  const fontSize = Number(context.options?.fontSize ?? 34);
  if (!Number.isFinite(fontSize) || fontSize < 12 || fontSize > 120) {
    throw new RangeError("Cỡ chữ phải từ 12 đến 120 px.");
  }
  if (!/^#[0-9a-f]{6}$/i.test(String(context.options?.color ?? "#8C4A60"))) {
    throw new TypeError("Màu chữ không hợp lệ.");
  }
  return context.canvas.addText({ ...context.options, content, zone });
}
