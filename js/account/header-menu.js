const sections = [
  ['profile', 'Thông tin tài khoản'],
  ['addresses', 'Sổ địa chỉ'],
  ['orders', 'Đơn hàng của tôi'],
  ['wishlist', 'Danh sách yêu thích'],
  ['designs', 'Thiết kế của tôi'],
  ['password', 'Đổi mật khẩu'],
];

// Tạo danh sách lối tắt cho mục tài khoản trên thanh điều hướng.
export function mountAccountMenu(entry) {
  const document = entry.ownerDocument;
  const wrap = document.createElement('div');
  wrap.className = 'account-entry-wrap';
  const menu = document.createElement('nav');
  menu.id = 'account-header-menu';
  menu.className = 'account-menu';
  menu.setAttribute('aria-label', 'Danh mục tài khoản');
  menu.hidden = true;
  for (const [id, label] of sections) {
    const link = document.createElement('a');
    link.href = `/account.html#${id}`;
    link.textContent = label;
    menu.append(link);
  }
  const logout = document.createElement('button');
  logout.type = 'button';
  logout.className = 'account-menu-logout';
  logout.dataset.accountLogout = '';
  logout.textContent = 'Đăng xuất';
  const status = document.createElement('p');
  status.className = 'account-menu-status';
  status.dataset.accountMenuStatus = '';
  status.setAttribute('role', 'status');
  menu.append(logout, status);
  entry.before(wrap);
  wrap.append(entry, menu);
  let enabled = false;

  // Đồng bộ trạng thái mở của menu với thuộc tính hỗ trợ trình đọc màn hình.
  function setOpen(open) {
    menu.hidden = !open;
    if (!open) status.textContent = '';
    if (enabled) entry.setAttribute('aria-expanded', String(open));
  }

  entry.addEventListener('click', event => {
    if (!enabled) return;
    event.preventDefault();
    setOpen(menu.hidden);
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  // Xử lý điều hướng bàn phím khi người dùng đang ở trong menu.
  wrap.addEventListener('keydown', event => {
    if (event.key === ' ' && event.target === entry && enabled) {
      event.preventDefault();
      if (!event.repeat) setOpen(menu.hidden);
    }
    if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault();
      setOpen(false);
      entry.focus();
    }
  });
  // Đóng menu khi tiêu điểm hoặc thao tác nhấn chuyển ra ngoài.
  wrap.addEventListener('focusout', event => {
    if (event.target === logout && logout.disabled && !event.relatedTarget) return;
    if (!wrap.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (!wrap.contains(event.target)) setOpen(false);
  });

  return {
    close: () => setOpen(false),
    setEnabled(active) {
      wrap.hidden = entry.hidden;
      if (active === enabled) return;
      enabled = active;
      setOpen(false);
      if (enabled) {
        entry.setAttribute('role', 'button');
        entry.setAttribute('aria-controls', menu.id);
      } else {
        entry.removeAttribute('role');
        entry.removeAttribute('aria-controls');
        entry.removeAttribute('aria-expanded');
      }
    },
  };
}
