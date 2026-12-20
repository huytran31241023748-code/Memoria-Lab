import { apiRequest } from '../core/api-client.js';
import { postAuth, authErrorMessage } from './request.js';
import { loginDestination, safeReturnPath } from './navigation.js';
import { mountAccountMenu } from './header-menu.js';
import { confirmLogout } from './confirm-logout.js';
import { mountMobileNavigation } from './mobile-navigation.js';

// Kết nối các thành phần dùng chung của thanh điều hướng với trạng thái đăng nhập.
export function mountAccountHeader(document, location = document.defaultView.location) {
  const entry = document.querySelector('[data-account-entry]');
  const guestLinks = document.querySelector('[data-account-guest]');
  if (!entry || !guestLinks || entry.dataset.sessionMounted) return;
  entry.dataset.sessionMounted = 'true';
  const alwaysVisible = entry.hasAttribute('data-account-always-visible');
  let accountName = entry.querySelector('[data-account-name]');
  const accountRole = entry.querySelector('[data-account-role]');
  const view = document.defaultView;
  const url = new URL(location.href);
  const returnPath = safeReturnPath(url.pathname + url.search + url.hash, location.href);
  for (const link of guestLinks.querySelectorAll('a')) {
    if (returnPath) {
      const destination = new URL(link.getAttribute('href'), location.href);
      destination.searchParams.set('next', returnPath);
      link.setAttribute('href', destination.pathname + destination.search);
    }
  }
  const loginForm = document.querySelector('[data-auth-form="login"]');
  const accountShell = document.querySelector('[data-account-shell]');
  const title = loginForm && document.querySelector('#auth-title');
  const description = loginForm && document.querySelector('[data-auth-description]');
  const initialTitle = title?.textContent;
  const initialDescription = description?.textContent;
  let state = { kind: 'loading' };
  let user = null;
  let announcedSession = null;
  let generation = 0;
  let loggedOut = false;
  let menu;
  let avatarImage;
  let avatarFallback;
  if (!alwaysVisible) {
    const avatar = document.createElement('span');
    avatar.className = 'account-entry-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatarFallback = entry.querySelector('svg');
    avatar.append(avatarFallback);
    avatarImage = document.createElement('img');
    avatarImage.alt = '';
    avatarImage.hidden = true;
    avatar.append(avatarImage);
    accountName = document.createElement('span');
    accountName.className = 'account-entry-name';
    const chevron = document.createElement('span');
    chevron.className = 'account-entry-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    entry.replaceChildren(avatar, accountName, chevron);
    menu = mountAccountMenu(entry);
  }
  if (!alwaysVisible) mountMobileNavigation(guestLinks);
  let avatarUserId = null;
  let avatarGeneration = 0;

  // Dọn ảnh cũ trước khi hiển thị ảnh của tài khoản khác.
  function clearAvatar() {
    avatarImage.removeAttribute('src');
    avatarImage.hidden = true;
    avatarFallback.removeAttribute('hidden');
  }

  // Chỉ áp dụng ảnh cho đúng tài khoản đã yêu cầu lúc bắt đầu tải.
  async function loadAvatar(id) {
    avatarUserId = id;
    const version = ++avatarGeneration;
    clearAvatar();
    if (!id) return;
    try {
      const result = await apiRequest('auth/avatar', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (version !== avatarGeneration || !result?.data?.url) return;
      const photo = new URL(result.data.url);
      if (photo.protocol !== 'https:') return;
      avatarImage.src = photo.href;
      avatarImage.hidden = false;
      avatarFallback.setAttribute('hidden', '');
    } catch {
      if (version === avatarGeneration) clearAvatar();
    }
  }
  avatarImage?.addEventListener('error', clearAvatar);
  if (loginForm) {
    const logout = document.createElement('button');
    logout.className = 'account-logout';
    logout.type = 'button';
    logout.textContent = 'Đăng xuất';
    logout.dataset.accountLogout = '';
    document.querySelector('[data-auth-success]').append(logout);
  }

  // Chọn liên kết và mục điều hướng tương ứng với vai trò của phiên.
  // Dựng thanh tài khoản từ trạng thái phiên. Phiên khách và quản trị có đích điều hướng riêng trước khi cập nhật thông báo hoặc ảnh đại diện.
  function render() {
    if (state.kind === 'user' || state.kind === 'guest') {
      const signature = state.kind === 'user' ? `${user.id}:${user.role}` : 'guest';
      if (signature !== announcedSession) {
        announcedSession = signature;
        document.dispatchEvent(new view.CustomEvent('memoria:session-changed'));
      }
    }
    entry.hidden = !user && !alwaysVisible;
    guestLinks.hidden = Boolean(user) || alwaysVisible;
    entry.dataset.accountState = state.kind;
    const admin = user?.role === 'admin';
    const displayName = user?.display_name || entry.dataset.accountFallback || 'Tài khoản';
    if (accountName) accountName.textContent = displayName;
    if (accountRole) {
      accountRole.hidden = !admin;
      accountRole.textContent = admin ? 'Admin' : '';
    }
    if (menu) {
      menu.setEnabled(user?.role === 'customer');
      entry.querySelector('.account-entry-chevron').hidden = admin;
    }
    if (menu && (user?.id ?? null) !== avatarUserId) {
      menu.close();
      loadAvatar(user?.id ?? null);
    }
    entry.setAttribute('href', alwaysVisible ? (admin ? 'admin-account.html' : 'login.html?next=%2Fadmin-account.html') : admin ? 'admin.html' : 'account.html');
    entry.setAttribute('aria-label', alwaysVisible ? `Tài khoản: ${displayName}` : admin ? 'Quản trị' : user ? `Tài khoản ${user.display_name}` : 'Tài khoản');
    entry.toggleAttribute('aria-busy', state.kind === 'loading');
    entry.title = state.kind === 'error' ? 'Chưa thể kiểm tra phiên đăng nhập. Vui lòng thử lại.' : displayName;
    if (admin && state.kind === 'user' && !loginForm && !alwaysVisible) {
      location.assign('/admin.html');
      return;
    }
    if (accountShell) {
      accountShell.querySelector('[data-account-placeholder]').hidden = !user || state.kind === 'loading';
      const status = accountShell.querySelector('[data-account-status]');
      status.textContent = state.kind === 'error' ? 'Chưa thể kiểm tra tài khoản. Vui lòng tải lại trang để thử lại.'
        : state.kind === 'loading' ? 'Đang kiểm tra tài khoản…' : '';
      status.hidden = state.kind === 'user';
      if (state.kind === 'guest') {
        const next = safeReturnPath('/account.html' + view.location.hash, location.href) || '/account.html';
        location.assign(`/login.html?next=${encodeURIComponent(next)}`);
      }
    }
    if (state.kind !== 'loading') {
      document.dispatchEvent(new view.CustomEvent('memoria:account-profile', {
        detail: state.kind === 'user' ? user : null,
      }));
    }
    if (!loginForm) return;
    const success = document.querySelector('[data-auth-success]');
    const formStatus = document.querySelector('[data-form-status]');
    loginForm.hidden = Boolean(user) || state.kind === 'loading';
    success.hidden = !user || state.kind === 'loading';
    for (const node of document.querySelectorAll('.auth-switch, .auth-divider')) node.hidden = Boolean(user);
    title.textContent = user ? 'Bạn đã đăng nhập' : initialTitle;
    description.textContent = user ? 'Tiếp tục khám phá những món quà dành cho bạn.' : initialDescription;
    if (user && state.kind === 'user') {
      success.querySelector('p').textContent = `Chào ${user.display_name}! Bạn đang đăng nhập với email ${user.email}.`;
      const next = loginDestination(user.role, url.searchParams.get('next'), location.href);
      success.querySelector('a').setAttribute('href', next);
      success.querySelector('a').textContent = admin ? 'Vào trang quản trị →' : 'Tiếp tục khám phá →';
      formStatus.hidden = true;
      if (admin) location.assign(next);
    } else if (state.kind === 'loading' || state.kind === 'error' || loggedOut) {
      success.querySelector('p').textContent = '';
      formStatus.textContent = state.kind === 'loading' ? 'Đang kiểm tra phiên đăng nhập…'
        : state.kind === 'error' ? 'Chưa thể kiểm tra phiên đăng nhập. Vui lòng tải lại trang để thử lại.' : 'Bạn đã đăng xuất.';
      formStatus.hidden = false;
    } else if (url.searchParams.get('password_changed') === '1') {
      formStatus.textContent = 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.';
      formStatus.hidden = false;
    } else if (url.searchParams.get('registered') === '1') {
      formStatus.textContent = 'Đăng ký thành công. Bạn hãy đăng nhập để tiếp tục.';
      formStatus.hidden = false;
    } else if (formStatus.textContent === 'Đang kiểm tra phiên đăng nhập…') formStatus.hidden = true;
  }
  // Kiểm tra lại phiên và bỏ qua kết quả của lần tải cũ.
  async function refresh() {
    const request = ++generation;
    state = { kind: 'loading' };
    render();
    try {
      const result = await apiRequest('auth/me', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      const current = result?.data;
      if (!result?.success || !Number.isInteger(current?.id) || !['customer', 'admin'].includes(current?.role)
        || typeof current.email !== 'string' || typeof current.display_name !== 'string') throw new Error('INVALID_AUTH_RESPONSE');
      if (request === generation) { user = current; state = { kind: 'user' }; }
    } catch (error) {
      if (request === generation) {
        state = { kind: error.status === 401 ? 'guest' : 'error' };
        if (state.kind === 'guest') user = null;
      }
    }
    if (request === generation) render();
    return state;
  }
  for (const logout of document.querySelectorAll('[data-account-logout]')) {
    // Chờ xác nhận đăng xuất rồi đồng bộ trạng thái sau phản hồi của máy chủ.
    logout.addEventListener('click', async () => {
      if (!await confirmLogout(document)) return;
      const menuStatus = logout.parentElement.querySelector('[data-account-menu-status]');
      if (menuStatus) menuStatus.textContent = '';
      logout.disabled = true;
      try {
        try { await postAuth('logout', {}); } catch (error) { if (error.status !== 401) throw error; }
        ++generation;
        loggedOut = true;
        user = null;
        state = { kind: 'guest' };
        loginForm?.reset();
        render();
      } catch (error) {
        if (menuStatus) {
          menuStatus.parentElement.hidden = false;
          entry.setAttribute('aria-expanded', 'true');
        }
        const status = menuStatus || document.querySelector('[data-form-status], [data-account-status]');
        if (status) { status.hidden = false; status.textContent = authErrorMessage(error); }
      } finally { logout.disabled = false; }
    });
  }
  // Cập nhật thanh điều hướng khi hồ sơ, ảnh hoặc phiên thay đổi ở phần khác của trang.
  document.addEventListener('memoria:auth-changed', () => { loggedOut = false; refresh(); });
  document.addEventListener('memoria:avatar-changed', () => { if (menu && user) loadAvatar(user.id); });
  document.addEventListener('memoria:profile-name-changed', event => {
    if (user?.id !== event.detail.id) return;
    user = { ...user, display_name: event.detail.display_name };
    if (accountName) accountName.textContent = user.display_name;
    if (alwaysVisible) entry.setAttribute('aria-label', `Tài khoản: ${user.display_name}`);
    else if (user.role !== 'admin') entry.setAttribute('aria-label', `Tài khoản ${user.display_name}`);
    entry.title = user.display_name;
  });
  // Kiểm tra lại phiên khi quay về thẻ trình duyệt hoặc khôi phục trang từ bộ nhớ.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  view.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  const ready = refresh();
  return { ready, refresh };
}

if (typeof document !== 'undefined') mountAccountHeader(document);
