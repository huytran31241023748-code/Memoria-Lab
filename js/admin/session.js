import { apiRequest } from '../core/api-client.js';
import { authErrorMessage, postAuth } from '../account/request.js';
import { confirmLogout } from '../account/confirm-logout.js';

// Theo dõi phiên của người đang truy cập khu vực quản trị.
export function mountAdminSession(document, { location = document.defaultView.location, onProfile = () => {} } = {}) {
  const view = document.defaultView;
  const content = document.querySelector('[data-admin-content]');
  const status = document.querySelector('[data-admin-session-status]');
  const logout = document.querySelector('[data-admin-logout]');
  const logoutStatus = document.querySelector('[data-admin-logout-status]');
  let generation = 0;

  // Chuẩn bị đường dẫn đăng nhập khi cần xác thực lại.
  function signIn() {
    const url = new URL(location.href);
    const next = encodeURIComponent(url.pathname + url.hash);
    location.assign(`/login.html?next=${next}`);
  }

  // Kiểm tra vai trò trước khi cho phép tiếp tục làm việc trên trang.
  async function refresh() {
    const attempt = ++generation;
    try {
      const result = await apiRequest('auth/me', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (attempt !== generation) return;
      if (!result?.success || !Number.isSafeInteger(result.data?.id)) throw new Error('INVALID_AUTH_RESPONSE');
      if (result.data.role !== 'admin') {
        content.hidden = true;
        location.assign('/account.html');
        return;
      }
      onProfile(result.data);
      content.hidden = false;
      status.hidden = true;
    } catch (error) {
      if (attempt !== generation) return;
      content.hidden = true;
      if (error.status === 401) signIn();
      else {
        status.textContent = 'Chưa thể kiểm tra phiên quản trị. Vui lòng tải lại trang.';
        status.hidden = false;
      }
    }
  }

  logout?.addEventListener('click', async () => {
    if (!await confirmLogout(document)) return;
    logout.disabled = true;
    if (logoutStatus) logoutStatus.textContent = '';
    try {
      try { await postAuth('logout', {}); } catch (error) { if (error.status !== 401) throw error; }
      generation++;
      content.hidden = true;
      location.assign('/login.html');
    } catch (error) {
      if (logoutStatus) logoutStatus.textContent = authErrorMessage(error);
    } finally {
      logout.disabled = false;
    }
  });
  // Xác minh lại khi phiên thay đổi hoặc khi trình duyệt khôi phục trang.
  document.addEventListener('memoria:auth-changed', refresh);
  view.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  return refresh();
}
