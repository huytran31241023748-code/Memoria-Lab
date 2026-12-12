import { apiRequest } from '../core/api-client.js';
import { postAuth, authErrorMessage } from './request.js';
import { safeReturnPath } from './navigation.js';

export function mountAccountHeader(document, location = document.defaultView.location) {
  const entry = document.querySelector('[data-account-entry]');
  const guestLinks = document.querySelector('[data-account-guest]');
  if (!entry || !guestLinks || entry.dataset.sessionMounted) return;
  entry.dataset.sessionMounted = 'true';
  const alwaysVisible = entry.hasAttribute('data-account-always-visible');
  const accountName = entry.querySelector('[data-account-name]');
  const accountRole = entry.querySelector('[data-account-role]');
  const view = document.defaultView;
  const url = new URL(location.href);
  const returnPath = safeReturnPath(url.pathname + url.search, location.href);
  for (const link of guestLinks.querySelectorAll('a')) {
    if (returnPath) {
      const destination = new URL(link.getAttribute('href'), location.href);
      destination.searchParams.set('next', returnPath);
      link.setAttribute('href', destination.pathname + destination.search);
    }
  }
  entry.setAttribute('href', 'account.html');
  const loginForm = document.querySelector('[data-auth-form="login"]');
  const accountShell = document.querySelector('[data-account-shell]');
  const title = loginForm && document.querySelector('#auth-title');
  const description = loginForm && document.querySelector('[data-auth-description]');
  const initialTitle = title?.textContent;
  const initialDescription = description?.textContent;
  let state = { kind: 'loading' };
  let user = null;
  let generation = 0;
  let loggedOut = false;
  if (loginForm) {
    const logout = document.createElement('button');
    logout.className = 'account-logout';
    logout.type = 'button';
    logout.textContent = 'Đăng xuất';
    logout.dataset.accountLogout = '';
    document.querySelector('[data-auth-success]').append(logout);
  }

  function render() {
    entry.hidden = !user && !alwaysVisible;
    guestLinks.hidden = Boolean(user) || alwaysVisible;
    entry.dataset.accountState = state.kind;
    const admin = user?.role === 'admin';
    const displayName = user?.display_name || entry.dataset.accountFallback || 'Tài khoản';
    entry.setAttribute('href', alwaysVisible ? entry.dataset.accountHref || 'account.html' : admin ? 'admin.html' : 'account.html');
    entry.setAttribute('aria-label', alwaysVisible ? `Tài khoản: ${displayName}` : admin ? 'Quản trị' : 'Tài khoản');
    entry.toggleAttribute('aria-busy', state.kind === 'loading');
    entry.title = state.kind === 'error' ? 'Chưa thể kiểm tra phiên đăng nhập. Vui lòng thử lại.' : admin ? 'Quản trị' : 'Tài khoản';
    if (accountName) accountName.textContent = displayName;
    if (accountRole) {
      accountRole.hidden = !admin;
      accountRole.textContent = admin ? 'Admin' : '';
    }
    if (accountShell) {
      accountShell.querySelector('[data-account-placeholder]').hidden = !user || state.kind === 'loading';
      const status = accountShell.querySelector('[data-account-status]');
      status.textContent = state.kind === 'error' ? 'Chưa thể kiểm tra tài khoản. Vui lòng tải lại trang để thử lại.'
        : state.kind === 'loading' ? 'Đang kiểm tra tài khoản…' : '';
      status.hidden = state.kind === 'user';
      if (state.kind === 'guest') location.assign('/login.html?next=%2Faccount.html');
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
      const next = safeReturnPath(url.searchParams.get('next'), location.href)
        || (admin ? '/admin.html' : '/index.html');
      success.querySelector('a').setAttribute('href', next);
      success.querySelector('a').textContent = next === '/admin.html' ? 'Vào trang quản trị →' : 'Tiếp tục khám phá →';
      formStatus.hidden = true;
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
    logout.addEventListener('click', async () => {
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
        const status = document.querySelector('[data-form-status], [data-account-status]');
        if (status) { status.hidden = false; status.textContent = authErrorMessage(error); }
      } finally { logout.disabled = false; }
    });
  }
  document.addEventListener('memoria:auth-changed', () => { loggedOut = false; refresh(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  view.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  const ready = refresh();
  return { ready, refresh };
}

if (typeof document !== 'undefined') mountAccountHeader(document);
