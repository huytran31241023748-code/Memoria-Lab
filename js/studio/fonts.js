import { isStudioMediaUrl } from "./media-url.js";

// Phân biệt phông tải lên bằng ID với phông tĩnh và các họ chữ dựng sẵn.
const uploaded = /^MLFont_([1-9]\d{0,9})_([1-9]\d{0,9})$/;
const staticFonts = new Map();
const loads = new Map();
const ready = new Set();
const builtins = new Set(["Arial", "Poppins", "Studio sticker"]);
const unavailable = "Không tải được phông chữ đã chọn. Hãy thử lại trước khi xuất ảnh.";

// Đăng ký các phông hợp lệ trong danh mục và tạo lựa chọn cho giao diện.
export function registerFonts(fonts, defaults) {
  for (const family of defaults) builtins.add(family);
  const options = [];
  for (const { name, id, font_file_id, url } of fonts) {
    if (!isStudioMediaUrl(url)) continue;
    if (url === "/api/assets/asset/" + id + "/media") {
      const family = "MLFont_" + id + "_" + font_file_id;
      if (uploaded.test(family)) options.push({ name, family });
    } else if (url.startsWith("/assets/studio/") && !builtins.has(name)
        && !name.startsWith("MLFont_") && !staticFonts.has(name)) {
      staticFonts.set(name, url);
      options.push({ name, family: name });
    }
  }
  return options;
}

// Tải FontFace vào document.fonts và ghi nhận lỗi bằng thông báo dùng chung.
async function loadFace(family, url) {
  try {
    const face = new FontFace(family, 'url("' + url + '")');
    await face.load();
    document.fonts.add(face);
    ready.add(family);
  } catch {
    throw Error(unavailable);
  }
}

// Đảm bảo phông có sẵn trước khi vẽ hoặc xuất nội dung chữ.
export async function ensureFont(family, sample = "Aa") {
  const match = uploaded.exec(family);
  const url = match
    ? "/api/assets/asset/" + match[1] + "/media?font_file_id=" + match[2]
    : staticFonts.get(family);
  if (!url) {
    if (!builtins.has(family)) throw Error("Không xác định được phông chữ cũ. Hãy kiểm tra tài nguyên đã dùng.");
    if (family === "Studio sticker" || family === "Arial" || !globalThis.document?.fonts?.load) return;
    try {
      const faces = await document.fonts.load('16px "' + family + '"', sample);
      if (!faces.length) throw Error(unavailable);
    } catch {
      throw Error(unavailable);
    }
    return;
  }
  if (!loads.has(family)) {
    loads.set(family, loadFace(family, url).catch(error => {
      loads.delete(family);
      throw error;
    }));
  }
  return loads.get(family);
}

// Chặn thao tác khi lớp chữ dùng phông tùy chỉnh chưa tải xong.
export function assertFontReady(family) {
  if (!builtins.has(family) && !ready.has(family)) throw Error(unavailable);
}

// Tải đồng thời các phông được tham chiếu bởi danh sách lớp chữ.
export async function ensureTextFonts(layers) {
  await Promise.all(layers.map(layer => ensureFont(layer.font_family, layer.content)));
}
