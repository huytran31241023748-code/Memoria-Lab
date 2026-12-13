import { isStudioMediaUrl } from './media-url.js';
const stickerDefinitions = [
  ["heart-pink", "Trái tim hồng", "#ec5d91", '<path d="M64 108 18 63C-4 38 29 8 52 32l12 13 12-13c23-24 56 6 34 31Z" fill="#ec5d91" stroke="#a83364" stroke-width="6"/><path d="M32 43c5-9 13-11 20-7" fill="none" stroke="#ffd9e7" stroke-width="7" stroke-linecap="round"/>'],
  ["bow-ribbon", "Nơ ruy-băng", "#ec6b9b", '<path d="M59 57 20 24Q7 17 10 38l7 34q3 10 14 4l29-15Zm10 0 39-33q13-7 10 14l-7 34q-3 10-14 4L67 61Z" fill="#ec6b9b" stroke="#a33b68" stroke-width="5"/><path d="m51 68-14 43 27-16 27 16-14-43" fill="#f3a5bf" stroke="#a33b68" stroke-width="5"/><ellipse cx="64" cy="58" rx="14" ry="12" fill="#ffd46a" stroke="#a33b68" stroke-width="4"/>'],
  ["crown-gold", "Vương miện", "#f0bf45", '<path d="m14 39 27 22 23-39 23 39 27-22-9 59H23Z" fill="#f0bf45" stroke="#9c6722" stroke-width="6" stroke-linejoin="round"/><path d="M25 81h78" stroke="#fff1b7" stroke-width="7"/><circle cx="14" cy="36" r="8" fill="#ef6388"/><circle cx="64" cy="20" r="8" fill="#7dc7d4"/><circle cx="114" cy="36" r="8" fill="#ef6388"/>'],
  ["cherry-blossom", "Hoa anh đào", "#f18db1", '<g fill="#f18db1" stroke="#bd587e" stroke-width="4"><ellipse cx="64" cy="33" rx="17" ry="25"/><ellipse cx="64" cy="33" rx="17" ry="25" transform="rotate(72 64 64)"/><ellipse cx="64" cy="33" rx="17" ry="25" transform="rotate(144 64 64)"/><ellipse cx="64" cy="33" rx="17" ry="25" transform="rotate(216 64 64)"/><ellipse cx="64" cy="33" rx="17" ry="25" transform="rotate(288 64 64)"/></g><circle cx="64" cy="64" r="12" fill="#ffd85c"/>'],
  ["sparkle-rainbow", "Lấp lánh", "#ffc947", '<path d="m64 9 13 39 39 16-39 13-13 39-13-39-39-13 39-16Z" fill="#ffc947" stroke="#d28b2b" stroke-width="5" stroke-linejoin="round"/><path d="m26 20 5 13 13 5-13 5-5 13-5-13-13-5 13-5Zm75 61 6 15 15 6-15 6-6 15-6-15-15-6 15-6Z" fill="#8cd7df" stroke="#fff" stroke-width="3"/>'],
  ["sunglasses", "Kính râm", "#4c557a", '<path d="M12 42h17l6 9h26l5-9h9l5 9h26l6-9h17l-5 43q-2 17-21 17-24 0-28-25H49q-4 25-28 25Q2 102 0 85Z" transform="translate(7 0) scale(.9 1)" fill="#4c557a" stroke="#222b49" stroke-width="6" stroke-linejoin="round"/><path d="m29 64 21 21m28-21 20 21" stroke="#91d9e8" stroke-width="7" stroke-linecap="round"/>'],
  ["music-note", "Nốt nhạc", "#8865cf", '<path d="M78 20v67a20 16 0 1 1-10-14V39l43-11v49a20 16 0 1 1-10-14V16Z" fill="#8865cf" stroke="#573a9d" stroke-width="6" stroke-linejoin="round"/><path d="M78 40 111 32" stroke="#ffd86e" stroke-width="7"/>'],
  ["rainbow", "Cầu vồng", "#e76c8d", '<path d="M16 91a48 48 0 0 1 96 0" fill="none" stroke="#e76c8d" stroke-width="14"/><path d="M30 91a34 34 0 0 1 68 0" fill="none" stroke="#f4c64e" stroke-width="13"/><path d="M44 91a20 20 0 0 1 40 0" fill="none" stroke="#65c7ad" stroke-width="13"/><path d="M12 94h104" stroke="#8f72cf" stroke-width="10" stroke-linecap="round"/><circle cx="21" cy="91" r="9" fill="#fff"/>'],
  ["butterfly", "Bướm", "#bf72cf", '<path d="M61 58C49 19 10 12 13 43q2 19 39 26C11 73 17 111 41 108q19-3 23-34c4 31 25 40 41 31q22-14-11-36c30-8 39-28 22-39q-27-17-44 28Z" fill="#bf72cf" stroke="#744092" stroke-width="5"/><path d="M64 45v45M57 47q-9-18-17-19m44 19q9-18 17-19" fill="none" stroke="#ffe17a" stroke-width="5" stroke-linecap="round"/><circle cx="39" cy="51" r="7" fill="#fff"/>'],
  ["christmas-tree", "Cây thông", "#329b71", '<path d="m64 10 19 27H72l24 28H80l29 31H19l29-31H32l24-28H45Z" fill="#329b71" stroke="#176748" stroke-width="5" stroke-linejoin="round"/><path d="M54 95v20h20V95" fill="#9b603a"/><circle cx="64" cy="45" r="6" fill="#ffd85c"/><circle cx="45" cy="72" r="6" fill="#f17b9a"/><circle cx="82" cy="78" r="6" fill="#84d8e2"/>'],
  ["snowflake", "Bông tuyết", "#66c9e2", '<g stroke="#48a9c8" stroke-width="8" stroke-linecap="round"><path d="M64 13v102M20 38l88 52M20 90l88-52"/><path d="m64 13-11 14m11-14 11 14M64 115l-11-14m11 14 11-14M20 38l18 1m-18-1 7 17m81-17-18 1m18-1-7 17M20 90l18-1m-18 1 7-17m81 17-18-1m18 1-7-17"/></g><circle cx="64" cy="64" r="8" fill="#fff"/>'],
  ["gold-bell", "Chuông vàng", "#f1bd42", '<path d="M64 17c-21 0-33 16-33 39v24L20 97h88L97 80V56c0-23-12-39-33-39Z" fill="#f1bd42" stroke="#a56c20" stroke-width="6"/><path d="M49 103a15 15 0 0 0 30 0" fill="#df785a" stroke="#a56c20" stroke-width="5"/><path d="M64 6v11" stroke="#a56c20" stroke-width="8" stroke-linecap="round"/><path d="M42 49q0-17 13-22" fill="none" stroke="#fff0b0" stroke-width="6" stroke-linecap="round"/>'],
  ["gift-box", "Hộp quà", "#ef6f8b", '<rect x="18" y="46" width="92" height="65" rx="8" fill="#ef6f8b" stroke="#a83c5e" stroke-width="6"/><path d="M64 47v64M18 67h92" stroke="#ffd25e" stroke-width="12"/><path d="M64 47C25 48 25 13 45 15q18 2 19 32Zm0 0c39 1 39-34 19-32q-18 2-19 32Z" fill="#ffd25e" stroke="#a83c5e" stroke-width="5"/>'],
  ["snowman", "Người tuyết", "#f7fbff", '<circle cx="64" cy="82" r="35" fill="#f7fbff" stroke="#8bc8dc" stroke-width="6"/><circle cx="64" cy="38" r="23" fill="#f7fbff" stroke="#8bc8dc" stroke-width="6"/><path d="m64 42 23 7-23 7Z" fill="#ef9b4a"/><circle cx="56" cy="34" r="3" fill="#33465d"/><circle cx="72" cy="34" r="3" fill="#33465d"/><path d="M47 13h34v9H47zm7-10h20v11H54Z" fill="#ed6f8c"/><circle cx="64" cy="77" r="4" fill="#516b80"/><circle cx="64" cy="94" r="4" fill="#516b80"/>'],
  ["candy-cane", "Kẹo gậy", "#ed6680", '<path d="M43 112V45a25 25 0 0 1 50 0v13H72V45a4 4 0 0 0-8 0v67Z" fill="#fff" stroke="#cc435f" stroke-width="6"/><path d="M43 80h21v18H43zm28-37h22v18H71zM43 44h22v18H43z" fill="#ed6680"/>'],
  ["gingerbread", "Bánh gừng", "#bd7845", '<path d="M64 15c-10-14-30 0-17 15-11-9-26 8-11 19l-9 40q-3 20 18 19h38q21 1 18-19l-9-40c15-11 0-28-11-19 13-15-7-29-17-15Z" fill="#bd7845" stroke="#84502f" stroke-width="6"/><circle cx="51" cy="47" r="4" fill="#fff"/><circle cx="77" cy="47" r="4" fill="#fff"/><path d="M52 72q12 12 24 0M51 88h26" fill="none" stroke="#fff1d2" stroke-width="6" stroke-linecap="round"/><circle cx="64" cy="61" r="4" fill="#ef6c87"/>'],
  ["mitten", "Găng tay", "#e7637e", '<path d="M43 108q-18 0-17-19l5-42q2-15 13-14t10 16l2 18 2-40q1-14 13-13t11 15v32l4-16q4-14 16-9t5 20l-8 38q-4 15-20 15Z" fill="#e7637e" stroke="#a33e60" stroke-width="6" stroke-linejoin="round"/><path d="M29 88h68v21H29Z" fill="#f5d477" stroke="#a33e60" stroke-width="5"/><path d="m44 94 6 8m16-8 6 8m15-8 6 8" stroke="#fff" stroke-width="4"/>'],
  ["ornament", "Quả châu", "#6dbbc8", '<circle cx="64" cy="70" r="38" fill="#6dbbc8" stroke="#337e91" stroke-width="6"/><path d="M52 31V17h24v14m-18-14q6-10 12 0" fill="#efbd48" stroke="#a56c20" stroke-width="5"/><path d="M39 70q25-24 50 0-25 24-50 0Z" fill="#ee7b91"/><circle cx="64" cy="70" r="7" fill="#ffe17a"/>'],
  ["holly", "Lá nhựa ruồi", "#388f65", '<path d="M62 64C21 65 11 41 17 20q24 2 42 25C47 17 61 7 83 11q5 24-12 42 26-22 41-13-3 28-35 33 11 15 2 36-26-5-29-30-10 27-34 25-1-22 15-40Z" fill="#388f65" stroke="#176045" stroke-width="5"/><circle cx="73" cy="69" r="12" fill="#ed5366"/><circle cx="91" cy="78" r="12" fill="#ed5366"/><circle cx="79" cy="91" r="12" fill="#ed5366"/>'],
  ["star-gold", "Ngôi sao vàng", "#f4c84f", '<path d="m64 8 14 37 40 2-31 24 11 39-34-22-34 22 11-39L10 47l40-2Z" fill="#f4c84f" stroke="#c28b2e" stroke-width="6" stroke-linejoin="round"/><path d="m64 24 7 26 25 1-20 15 7 25-19-14" fill="none" stroke="#fff0ad" stroke-width="5"/>'],
  ["moon-stars", "Trăng và sao", "#8d7ad2", '<path d="M84 17a45 45 0 1 0 28 75A42 42 0 0 1 84 17Z" fill="#8d7ad2" stroke="#5d4b9b" stroke-width="6"/><path d="m35 23 5 13 13 5-13 5-5 13-5-13-13-5 13-5Zm66 48 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#ffd967"/>'],
  ["sunflower", "Hoa hướng dương", "#f1b942", '<g fill="#f1b942" stroke="#cc8730" stroke-width="4"><ellipse cx="64" cy="27" rx="12" ry="21"/><ellipse cx="64" cy="27" rx="12" ry="21" transform="rotate(45 64 64)"/><ellipse cx="64" cy="27" rx="12" ry="21" transform="rotate(90 64 64)"/><ellipse cx="64" cy="27" rx="12" ry="21" transform="rotate(135 64 64)"/></g><circle cx="64" cy="64" r="22" fill="#805436"/><circle cx="55" cy="58" r="3" fill="#ffe18b"/><circle cx="72" cy="70" r="3" fill="#ffe18b"/>'],
  ["camera", "Máy ảnh", "#78afcc", '<path d="M17 40h22l8-12h34l8 12h22q8 0 8 9v49q0 8-8 8H17q-8 0-8-8V49q0-9 8-9Z" fill="#78afcc" stroke="#3d718f" stroke-width="6"/><circle cx="64" cy="70" r="24" fill="#f6f7fa" stroke="#3d718f" stroke-width="6"/><circle cx="64" cy="70" r="13" fill="#ed7f9b"/><circle cx="100" cy="53" r="5" fill="#ffd65c"/>'],
  ["confetti", "Pháo giấy", "#ed7691", '<path d="m25 20 15-8 15 28-15 8Zm57 4 14 5-10 31-14-5Zm-55 54 28-11 10 30-28 11Zm43 3 28 3-4 32-28-3Z" fill="#ed7691" stroke="#b94d70" stroke-width="4" stroke-linejoin="round"/><circle cx="76" cy="22" r="9" fill="#5bbda7"/><circle cx="18" cy="62" r="8" fill="#f1c74c"/><path d="M105 17v18m-9-9h18M52 53v16m-8-8h16" stroke="#8d71cb" stroke-width="6" stroke-linecap="round"/>'],
];

export const STUDIO_STICKERS = Object.freeze(stickerDefinitions.map(([id, label, color, body]) => ({
  id,
  label,
  color,
  marker: `[[sticker:${id}]]`,
  dataUri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">${body}</svg>`)}`,
})));

const stickerById = new Map(STUDIO_STICKERS.map((sticker) => [sticker.id, sticker]));
const stickerByMarker = new Map(STUDIO_STICKERS.map((sticker) => [sticker.marker, sticker]));

// Mẫu lưu trong thiết kế cũ vẫn ở bộ gốc; catalog SQL quyết định nút chọn cho thiết kế mới.
export function registerStudioCatalogSticker({id,label,url}) {
  if (!/^[A-Za-z0-9_-]{2,64}$/.test(id) || typeof label !== 'string' || !isStudioMediaUrl(url)) return null;
  const existing=stickerById.get(id);
  if(existing)return existing;
  const sticker={id,label,color:'#9b5073',marker:`[[sticker:${id}]]`,dataUri:url};
  stickerById.set(id,sticker);stickerByMarker.set(sticker.marker,sticker);
  return sticker;
}

export function getStudioSticker(id) {
  return stickerById.get(id) || null;
}

export function getStudioStickerByMarker(marker) {
  return stickerByMarker.get(marker) || null;
}
