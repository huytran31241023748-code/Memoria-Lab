// Chỉ chấp nhận URL media nội bộ hợp lệ, đồng thời chặn đường dẫn thư mục thoát ra ngoài.
export function isStudioMediaUrl(url) {
  if (typeof url !== 'string') return false;
  if (/^\/api\/assets\/(?:template|asset)\/[1-9]\d*\/media$/.test(url)) return true;
  if (!/^\/assets\/studio\/[\w./-]+$/.test(url)) return false;
  return url.slice('/assets/studio/'.length).split('/').every(part => part && part !== '.' && part !== '..');
}
