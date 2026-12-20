import { mountAccountProfile, mountPasswordChange } from '../account/profile.js';
import { mountAccountAvatar } from '../account/avatar.js';
import { syncAdminAccountHeader } from '../account/admin-header.js';
import { mountAdminSession } from '../admin/session.js';

// Dùng lại phần xử lý hồ sơ, đổi mật khẩu và ảnh đại diện của tài khoản cho trang Admin.
export function mountAdminAccount(document, location = document.defaultView.location) {
  mountAccountProfile(document);
  mountPasswordChange(document, location);
  mountAccountAvatar(document);
  const view = document.defaultView;
  const tabs = document.querySelectorAll('.account-section-link');
  const sidebar = document.getElementById('admin-account-sidebar');
  const toggle = document.getElementById('admin-account-menu-toggle');
  const mobile = view.matchMedia?.('(max-width: 767px)');
  // Cập nhật trạng thái mở của menu tài khoản trên màn hình nhỏ.
  function setMenuOpen(open) {
    sidebar.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Ẩn menu' : 'Mở menu';
  }
  setMenuOpen(!mobile?.matches);
  mobile?.addEventListener('change', event => setMenuOpen(!event.matches));
  // Xử lý nút mở menu và phím Escape khi đang điều hướng bằng bàn phím.
  toggle.addEventListener('click', () => setMenuOpen(sidebar.hidden));
  sidebar.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    setMenuOpen(false);
    toggle.focus();
  });
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      if (mobile?.matches) {
        setMenuOpen(false);
        toggle.focus({ preventScroll: true });
      }
    });
  }
  // Đọc phần sau dấu thăng để chuyển giữa hồ sơ quản trị và đổi mật khẩu.
  function showSection() {
    const active = view.location.hash === '#password' ? 'password' : 'profile';
    for (const tab of tabs) {
      const selected = tab.hash === '#' + active;
      document.querySelector(tab.hash).hidden = !selected;
      if (selected) tab.setAttribute('aria-current', 'location');
      else tab.removeAttribute('aria-current');
    }
  }
  view.addEventListener('hashchange', showSection);
  showSection();
  let headerReady;
  const sessionReady = mountAdminSession(document, { location, onProfile(user) {
    headerReady ??= syncAdminAccountHeader(document);
    document.dispatchEvent(new view.CustomEvent('memoria:account-profile', { detail: user }));
  } });
  return sessionReady.then(() => headerReady);
}

if (typeof document !== 'undefined') mountAdminAccount(document);
