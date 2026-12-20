// Vũ Huy: chuẩn hóa tiếng Việt cho đề xuất — bỏ dấu, đ→d, chữ thường, chỉ giữ chữ/số.
const STOP_WORDS = new Set(['va', 'cho', 'cua', 'mot', 'nhung', 'cac', 'la', 'voi', 'de', 'the', 'and', 'for']);

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function tokenize(value) {
  const tokens = normalizeText(value).split(' ').filter(token => token.length >= 2 && !STOP_WORDS.has(token));
  return [...new Set(tokens)];
}

// Gom toàn bộ chuỗi trong specs (kể cả filterAttributes lồng nhau) để tìm theo nội dung sản phẩm.
function collectStrings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach(item => collectStrings(item, out));
  else if (value && typeof value === 'object') Object.values(value).forEach(item => collectStrings(item, out));
  return out;
}

// Ý định tìm kiếm quà tặng: cụm từ khách gõ -> từ ngữ/thuộc tính liên quan để so với DỮ LIỆU THẬT của sản phẩm
// (tên, mô tả, danh mục, specs, product_components). Không ánh xạ thẳng tới mã sản phẩm nào.
// terms: cụm từ (đã chuẩn hóa) tìm trong nội dung sản phẩm; features: đặc trưng thành phần (vd. qr:1).
const SEARCH_INTENTS = Object.freeze([
  { label: 'quà sinh nhật', match: ['sinh nhat', 'birthday'], terms: ['loi chuc', 'chuc mung', 'thiep', 'qua tang', 'trao tang', 'loi nhan'] },
  { label: 'ảnh kỷ niệm', match: ['anh ky niem', 'luu niem', 'ky niem'], terms: ['khung', 'dai anh', 'photostrip', 'scrapbook', 'khoanh khac', 'ky niem'] },
  { label: 'quà đôi', match: ['qua doi', 'cap doi', 'nguoi yeu', 'valentine'], terms: ['nguoi thuong', 'ky niem', 'khoanh khac', 'loi nhan'] },
  { label: 'mã QR', match: ['qr', 'ma qr', 'nhac nen'], terms: ['ma qr'], features: ['qr:1'] },
  { label: 'để bàn', match: ['de ban', 'trung bay', 'trang tri ban'], terms: ['de ban', 'trung bay'] },
  { label: 'lời cảm ơn', match: ['cam on', 'tri an', 'thay co'], terms: ['loi cam on', 'loi chuc', 'thiep'] },
  { label: 'quà bạn bè', match: ['ban be', 'ban than', 'hoi ban'], terms: ['ban be', 'nguoi ban', 'photostrip'] },
]);

function detectIntents(value) {
  const text = ' ' + normalizeText(value) + ' ';
  return SEARCH_INTENTS.filter(intent => intent.match.some(phrase => text.includes(' ' + phrase + ' ')));
}

module.exports = { normalizeText, tokenize, collectStrings, detectIntents, SEARCH_INTENTS };
