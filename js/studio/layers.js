import { getStudioStickerByMarker } from "./sticker-catalog.js";

// Kết hợp ảnh, sticker và chữ thành danh sách lớp theo thứ tự z-index.
export function editStudioLayers(context) {
  const config = context.canvas.getConfig();
  return [
    ...config.image_transforms.map((item) => ({ id: `image-slot-${item.slot_index}`, type: "image", label: `Ảnh ${item.slot_index}`, z_index: item.z_index })),
    ...config.sticker_layers.map((item, index) => ({ id: `sticker-layer-${index + 1}`, type: "sticker", label: "Sticker", z_index: item.z_index })),
    ...config.text_layers.map((item, index) => ({
      id: `text-layer-${index + 1}`,
      type: getStudioStickerByMarker(item.content) ? "sticker" : "text",
      label: getStudioStickerByMarker(item.content)?.label || item.content || "Chữ",
      z_index: item.z_index,
    })),
  ].sort((a, b) => a.z_index - b.z_index);
}
