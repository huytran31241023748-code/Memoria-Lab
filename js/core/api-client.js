// Chỉ dùng ở các trang/module mới có type="module"; chưa thay luồng localStorage hiện có.
export async function apiRequest(resource, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body && typeof options.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type','application/json');
  const response = await fetch(`/api/${resource.replace(/^\/+/, '')}`, { ...options, headers, credentials:'same-origin' });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'Không thể kết nối chức năng. Vui lòng thử lại.');
    error.code = payload?.error?.code || 'HTTP_ERROR';
    error.status = response.status;
    if (payload?.error?.details) error.details = payload.error.details;
    throw error;
  }
  return payload;
}
