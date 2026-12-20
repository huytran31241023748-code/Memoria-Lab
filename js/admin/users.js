import { apiRequest } from '../core/api-client.js';

// Chuẩn hóa cách hiển thị mã, vai trò và trạng thái trước khi dựng danh sách.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const accountCode = user => `ND${String(user.user_id).padStart(3,'0')}`;
const roleLabel = role => ({admin:'Quản trị viên',customer:'Khách hàng'}[role] || 'Chưa xác định');
const statusLabel = status => ({active:'Hoạt động',locked:'Đã khóa'}[status] || 'Chưa xác định');
const avatar = user => `<span class="au-avatar" aria-hidden="true">${esc((user.display_name || '').trim().split(/\s+/).filter(word => /\p{L}/u.test(word)).at(-1)?.match(/\p{L}/u)?.[0].toLocaleUpperCase('vi-VN') || '?')}</span>`;
const roleBadge = user => `<span class="au-badge" data-role="${user.role === 'admin' ? 'admin' : 'customer'}">${roleLabel(user.role)}</span>`;
const statusBadge = user => `<span class="au-badge" data-status="${user.status === 'active' ? 'active' : 'locked'}">${statusLabel(user.status)}</span>`;
const dateLabel = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : '—';
const actionText = user => user.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa';
const errorText = (error, fallback) => error.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : error.status === 403 ? 'Bạn không có quyền quản lý người dùng.' : fallback;
const actions = user => `<button type="button" data-au-view="${user.user_id}">Xem</button><button type="button" class="au-status-action" data-au-status="${user.user_id}" ${user.isSelf ? 'title="Không thể tự khóa tài khoản đang đăng nhập"' : ""} ${!user.isSelf && ['active','locked'].includes(user.status) ? '' : 'disabled'}>${actionText(user)}</button>`;
const markup = `<div class="au-toolbar">
 <form class="au-search" data-au-search-form role="search" aria-label="Tìm kiếm người dùng"><label><span class="au-sr-only">Tìm kiếm người dùng</span><input type="search" data-au-search maxlength="200" autocomplete="off" placeholder="Tìm theo mã, họ tên, email, số điện thoại…"></label><button type="submit" data-au-search-apply aria-label="Áp dụng tìm kiếm" title="Tìm kiếm"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button></form>
 <div class="au-stat"><span>Tổng tài khoản</span><strong data-au-total>—</strong></div></div>
 <div data-au-results></div><nav class="au-pagination" data-au-pagination hidden aria-label="Phân trang người dùng"><span data-au-count></span><div><button type="button" data-au-prev aria-label="Trang trước">‹</button><span data-au-pages></span><button type="button" data-au-next aria-label="Trang sau">›</button></div></nav>
 <p class="au-notice" data-au-notice role="status" aria-live="polite" hidden></p>
 <dialog class="au-dialog" data-au-detail aria-labelledby="au-detail-title"><header><h2 id="au-detail-title">Chi tiết tài khoản</h2></header><div data-au-detail-body></div><footer><button type="button" data-au-detail-close>Đóng</button><span data-au-detail-action></span></footer></dialog>
 <dialog class="au-dialog au-confirm" data-au-confirm aria-labelledby="au-confirm-title"><header><h2 id="au-confirm-title"></h2></header><div class="au-confirm-body"><p data-au-confirm-account></p><p data-au-confirm-description></p><p class="au-error" data-au-confirm-feedback role="status" aria-live="polite"></p></div><footer><button type="button" data-au-cancel>Hủy</button><button type="button" class="au-primary" data-au-confirm-save>Xác nhận</button></footer></dialog>`;

// Dùng lại API danh sách và đổi trạng thái của PR67. Máy chủ tìm kiếm trước khi phân trang.
export function manageAdminUsers({ root, request = apiRequest }) {
  if (!root) throw new Error('ADMIN_USERS_ROOT_REQUIRED');
  const doc = root.ownerDocument, view = doc.defaultView, $ = selector => root.querySelector(selector);
  root.classList.add('admin-users'); root.innerHTML = markup;
  let page = 1, limit = 20, total = 0, rows = [], generation = 0, controller, disposed = false, busy = false;
  let detailId = null, confirmation = null, detailOpener, confirmOpener;
  let systemTotal = null, searchTimer;
  const find = id => rows.find(user => user.user_id === Number(id));
  function show(dialog) { if (dialog.open) return; if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open',''); }
  function close(dialog) { if (!dialog.open) return; if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
  // Trả tiêu điểm về nút của đúng tài khoản sau khi đóng hộp thoại.
  function focusAction(id) {
    const container = view.matchMedia?.('(max-width:767px)').matches ? '.au-cards' : '.au-table-wrap';
    $(`${container} [data-au-view="${id}"]`)?.focus();
  }
  function closeDetail() { close($('[data-au-detail]')); if (detailOpener?.isConnected) detailOpener.focus(); else focusAction(detailId); }
  // Dọn lựa chọn đang chờ xác nhận trước khi quay lại danh sách.
  function closeConfirmation() {
    close($('[data-au-confirm]'));
    if (confirmOpener?.isConnected) confirmOpener.focus();
    else if ($('[data-au-detail]').open) $('[data-au-detail-action] button')?.focus();
    else focusAction(confirmation?.userId);
    confirmation = null;
  }
  function notice(message) { $('[data-au-notice]').textContent = message; $('[data-au-notice]').hidden = !message; }
  let supportsGlobalSearch = false;
  // Đồng bộ nút chuyển trang với số kết quả và trạng thái tải.
  function controls() {
    root.querySelectorAll('[data-au-view],[data-au-status],[data-au-page],[data-au-prev],[data-au-next],[data-au-cancel],[data-au-confirm-save],[data-au-search],[data-au-search-apply]').forEach(button => {
      button.disabled = busy || ('auStatus' in button.dataset && (find(button.dataset.auStatus)?.isSelf || !['active','locked'].includes(find(button.dataset.auStatus)?.status)));
    });
    $('[data-au-search]').disabled = busy || !supportsGlobalSearch;
    $('[data-au-search-apply]').disabled = busy || !supportsGlobalSearch;
    $('[data-au-search]').placeholder = supportsGlobalSearch ? 'Tìm theo mã, tên, email, số điện thoại' : 'Tìm kiếm chờ cập nhật hệ thống';
    $('[data-au-prev]').disabled = busy || page <= 1; $('[data-au-next]').disabled = busy || page * limit >= total;
    $('[data-au-confirm]').setAttribute('aria-busy', String(busy));
  }
  // Dùng dữ liệu của hàng đã chọn để mở hồ sơ nhanh.
  function renderDetail() {
    const user = find(detailId); if (!user) return;
    $('#au-detail-title').textContent = `Chi tiết tài khoản — ${accountCode(user)}`;
    $('[data-au-detail-body]').innerHTML = `<div class="au-person">${avatar(user)}<div><h3>${esc(user.display_name || 'Chưa có họ tên')}</h3><div class="au-person-badges">${roleBadge(user)}${statusBadge(user)}</div></div></div>
      <dl class="au-detail-fields">${[['Mã tài khoản',accountCode(user)],['Họ tên',user.display_name || '—'],['Email',user.email || '—'],['Số điện thoại',user.phone || '—'],['Vai trò',roleLabel(user.role)],['Trạng thái tài khoản',statusLabel(user.status)],['Ngày tạo tài khoản',dateLabel(user.created_at)]].map(([label,value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
    $('[data-au-detail-action]').innerHTML = `<button type="button" class="au-status-action" data-au-status="${user.user_id}">${actionText(user)}</button>`;
    controls();
  }
  // Dựng bảng và thẻ trên điện thoại từ cùng một danh sách người dùng.
  function render() {
    const body = rows.map(user => `<tr><td class="au-code">${accountCode(user)}</td><td><div class="au-name">${avatar(user)}<strong>${esc(user.display_name || 'Chưa có họ tên')}</strong></div></td><td class="au-optional">${esc(user.phone || '—')}</td><td>${esc(user.email || '—')}</td><td>${roleBadge(user)}</td><td>${statusBadge(user)}</td><td class="au-optional">${dateLabel(user.created_at)}</td><td><div class="au-actions">${actions(user)}</div></td></tr>`).join('');
    const cards = rows.map(user => `<article class="au-card"><div class="au-card-top"><span class="au-code">${accountCode(user)}</span>${roleBadge(user)}</div><div class="au-name">${avatar(user)}<div><h3>${esc(user.display_name || 'Chưa có họ tên')}</h3><p class="au-email">${esc(user.email || '—')}</p></div></div><dl class="au-card-meta"><div><dt>Số điện thoại</dt><dd>${esc(user.phone || '—')}</dd></div><div><dt>Ngày tạo</dt><dd>${dateLabel(user.created_at)}</dd></div><div><dt>Trạng thái</dt><dd>${statusBadge(user)}</dd></div></dl><footer class="au-actions">${actions(user)}</footer></article>`).join('');
    $('[data-au-results]').innerHTML = `<div class="au-table-wrap admin-users-table"><table><caption class="au-sr-only">Danh sách người dùng</caption><thead><tr>${['Mã tài khoản','Họ và tên','Số điện thoại','Email','Vai trò','Trạng thái','Ngày tạo','Thao tác'].map((label,i) => `<th scope="col" ${[2,6].includes(i) ? 'class="au-optional"' : ''}>${label}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><div class="au-cards">${cards}</div>`;
    const pages = Math.max(1,Math.ceil(total/limit));
    $('[data-au-pages]').innerHTML = Array.from({length:Math.min(5,pages)},(_,i) => Math.min(Math.max(1,page-2),Math.max(1,pages-4))+i).map(n => `<button type="button" data-au-page="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join('');
    $('[data-au-count]').textContent = `Hiển thị ${(page-1)*limit+1}–${Math.min(page*limit,total)} trong ${total} tài khoản`;
    $('[data-au-pagination]').hidden = !total;
    if ($('[data-au-detail]').open) renderDetail(); controls();
  }
  // Hiển thị khung chờ trong lúc truy vấn danh sách.
  function loading() {
    $('[data-au-total]').textContent = systemTotal === null ? '—' : new Intl.NumberFormat('vi-VN').format(systemTotal);
    $('[data-au-results]').innerHTML = `<div class="au-loading" data-au-skeleton role="status"><span class="au-sr-only">Đang tải người dùng…</span><div aria-hidden="true">${Array.from({length:6},() => '<div class="au-skeleton-row"><i></i><span></span><span></span><span></span></div>').join('')}</div></div>`;
    $('[data-au-pagination]').hidden = true;
  }
  // Chỉ nhận kết quả của lần tải mới nhất khi chuyển trang hoặc tìm kiếm liên tục.
  async function load(background = false) {
    if (disposed || busy) return;
    // Làm mới ngầm không ngắt tìm kiếm hay thao tác trong hộp thoại.
    const interacting = () => busy || confirmation || $('[data-au-detail]').open;
    if (background && (interacting() || root.hasAttribute('aria-busy') || $('[data-au-retry]'))) return;
    view.clearTimeout(searchTimer);
    const term = supportsGlobalSearch ? $('[data-au-search]').value.trim() : '';
    const version = ++generation; controller?.abort(); controller = new AbortController();
    if (!background) {
      close($('[data-au-confirm]')); close($('[data-au-detail]')); confirmation = null; rows = []; notice('');
      loading();
    }
    root.setAttribute('aria-busy','true');
    try {
      const result = await request(`admin/users?page=${page}&limit=20${term ? `&q=${encodeURIComponent(term)}` : ''}`,{cache:'no-store',signal:controller.signal});
      if (disposed || version !== generation) return;
      if (background && interacting()) return;
      const data = result?.data;
      if (!result?.success || !Array.isArray(data?.users) || !Number.isSafeInteger(data.total) || data.total < 0 || !Number.isSafeInteger(data.limit) || data.limit < 1 || data.limit > 50 || data.users.some(user => !Number.isSafeInteger(user.user_id) || user.user_id < 1)) throw Error('INVALID_USERS_RESPONSE');
      supportsGlobalSearch = data.total_all !== undefined;
      const globalTotal = supportsGlobalSearch ? data.total_all : data.total;
      if (!Number.isSafeInteger(globalTotal) || globalTotal < data.total) throw Error('INVALID_USERS_TOTAL');
      // Giữ tiêu điểm và vị trí cuộn khi kết quả không đổi.
      const nextRows = data.users.map(user => ({...user, isSelf:user.user_id===data.current_user_id}));
      if (background && globalTotal === systemTotal && data.total === total && data.limit === limit
          && JSON.stringify(rows) === JSON.stringify(nextRows)) return;
      systemTotal = globalTotal;
      total = data.total; limit = data.limit;
      if (page > Math.max(1,Math.ceil(total/limit))) { page = Math.max(1,Math.ceil(total/limit)); return load(); }
      rows = nextRows; $('[data-au-total]').textContent = new Intl.NumberFormat('vi-VN').format(systemTotal);
      if (!rows.length) $('[data-au-pagination]').hidden = true;
      if (!rows.length) $('[data-au-results]').innerHTML = `<div class="au-state" role="status"><h2>${term ? 'Không tìm thấy người dùng phù hợp' : 'Chưa có tài khoản'}</h2><p>${term ? 'Thử từ khóa khác hoặc xóa từ khóa để xem toàn bộ danh sách.' : 'Danh sách người dùng hiện chưa có dữ liệu.'}</p></div>`;
      else render();
    } catch (error) {
      if (background && ![401,403].includes(error.status)) return;
      if (!disposed && version === generation && error.name !== 'AbortError') {
        $('[data-au-total]').textContent = systemTotal === null ? '—' : new Intl.NumberFormat('vi-VN').format(systemTotal); $('[data-au-results]').innerHTML = `<div class="au-state" role="alert"><h2>Không tải được người dùng</h2><p>${esc(errorText(error,'Không tải được dữ liệu người dùng. Vui lòng thử lại.'))}</p><button type="button" class="au-primary" data-au-retry>Thử lại</button></div>`;
      }
    } finally { if (version === generation) { root.removeAttribute('aria-busy'); controls(); } }
  }
  // Ghi nhớ tài khoản và nút đã mở hộp xác nhận khóa hoặc mở khóa.
  function ask(user, opener) {
    if (!user || user.isSelf || busy || !['active','locked'].includes(user.status)) return;
    confirmation = {userId:user.user_id,status:user.status === 'active' ? 'locked' : 'active'}; confirmOpener = opener;
    $('#au-confirm-title').textContent = confirmation.status === 'locked' ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?';
    $('[data-au-confirm-account]').textContent = `${accountCode(user)} · ${user.display_name || 'Chưa có họ tên'} · ${user.email || '—'}`;
    $('[data-au-confirm-description]').textContent = confirmation.status === 'locked' ? 'Tài khoản sẽ không thể đăng nhập. Các phiên đang mở sẽ bị thu hồi.' : 'Tài khoản có thể đăng nhập trở lại. Các phiên đã bị thu hồi vẫn cần đăng nhập lại.';
    $('[data-au-confirm-feedback]').textContent = ''; $('[data-au-confirm-save]').textContent = confirmation.status === 'locked' ? 'Khóa tài khoản' : 'Mở khóa';
    controls(); show($('[data-au-confirm]')); $('[data-au-cancel]').focus();
  }
  // Gửi thay đổi đã xác nhận và cập nhật giao diện theo kết quả máy chủ.
  async function saveStatus() {
    if (!confirmation || busy) return;
    const change = {...confirmation}, user = find(change.userId); if (!user) return;
    busy = true; controls(); $('[data-au-confirm-feedback]').textContent = 'Đang cập nhật tài khoản…';
    try {
      const result = await request(`admin/users/${user.user_id}/status`,{method:'PATCH',body:JSON.stringify({status:change.status})});
      if (!result?.success || result.data?.user_id !== change.userId || result.data?.status !== change.status) throw Error('UPDATE_FAILED');
      if (disposed) return;
      user.status = result.data.status; render();
      busy = false; controls(); closeConfirmation(); notice(change.status === 'locked' ? 'Đã khóa tài khoản. Các phiên đang mở đã được thu hồi.' : 'Đã mở khóa tài khoản. Người dùng có thể đăng nhập lại.');
    } catch (error) {
      if (!disposed) $('[data-au-confirm-feedback]').textContent = errorText(error,'Không cập nhật được tài khoản. Vui lòng thử lại hoặc tải lại danh sách để kiểm tra trạng thái.');
    } finally { busy = false; if (!disposed) controls(); }
  }
  // Phân loại thao tác xem, đổi trạng thái và chuyển trang từ nút được nhấn.
  function click(event) {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    const keys = button.dataset;
    if ('auView' in keys) { detailId = Number(keys.auView); detailOpener = button; renderDetail(); show($('[data-au-detail]')); $('[data-au-detail-close]').focus(); }
    if ('auStatus' in keys) ask(find(keys.auStatus),button);
    if ('auDetailClose' in keys) closeDetail();
    if ('auCancel' in keys && !busy) closeConfirmation();
    if ('auConfirmSave' in keys) saveStatus();
    if ('auRetry' in keys) load();
    if ('auPrev' in keys || 'auNext' in keys || 'auPage' in keys) { page = 'auPage' in keys ? Number(keys.auPage) : page + ('auNext' in keys ? 1 : -1); load(); }
  }
  const cancelConfirm = event => { event.preventDefault(); if (!busy) closeConfirmation(); };
  const cancelDetail = event => { event.preventDefault(); if (!busy) closeDetail(); };
  // Chờ người dùng ngừng nhập trước khi gửi truy vấn tìm kiếm.
  function search(event) {
    if (!event.target.matches('[data-au-search]') || busy || !supportsGlobalSearch) return;
    view.clearTimeout(searchTimer); generation++; controller?.abort(); page = 1; rows = [];
    loading(); root.setAttribute('aria-busy','true'); controls();
    searchTimer = view.setTimeout(load,300);
  }
  // Áp dụng ngay từ khóa khi người dùng chủ động gửi biểu mẫu.
  function applySearch(event) {
    if (!event.target.matches('[data-au-search-form]')) return;
    event.preventDefault(); if (busy || !supportsGlobalSearch) return;
    page = 1; load();
  }
  root.addEventListener('click',click); root.addEventListener('input',search); root.addEventListener('submit',applySearch); $('[data-au-confirm]').addEventListener('cancel',cancelConfirm); $('[data-au-detail]').addEventListener('cancel',cancelDetail);
  controls();
  return {load,dispose() { disposed = true; generation++; view.clearTimeout(searchTimer); controller?.abort(); close($('[data-au-confirm]')); close($('[data-au-detail]')); root.removeEventListener('click',click); root.removeEventListener('input',search); root.removeEventListener('submit',applySearch); root.replaceChildren(); }};
}
// Khởi tạo mục người dùng theo trạng thái hiển thị của khung quản trị.
export function mountAdminUsers(doc = document, request = apiRequest) {
  const panel = doc.querySelector('[data-admin-panel="users"]'), root = panel?.querySelector('#admin-users-content');
  if (!root || panel.dataset.usersBound) return;
  panel.dataset.usersBound = 'true'; const users = manageAdminUsers({root,request});
  // Chỉ đọc lại danh sách đang hiển thị, kể cả khi Admin vừa quay lại thẻ.
  const open = () => { if (!panel.hidden) users.load(); };
  const refresh = () => { if (!panel.hidden && !doc.hidden) users.load(true); };
  // Không gia hạn phiên liên tục khi quản trị viên bỏ máy.
  let active = true;
  const markActive = () => { active = true; };
  const events = ['pointerdown','keydown','wheel','touchstart'];
  for (const name of events) doc.addEventListener(name,markActive,{passive:true});
  const timer = doc.defaultView.setInterval(() => {
    if (!active || panel.hidden || doc.hidden || root.querySelector('dialog[open]')) return;
    active = false;
    refresh();
  }, 30000);
  panel.addEventListener('admin:pagechange',open);
  doc.addEventListener('visibilitychange',refresh);
  open();
  return { load:users.load, dispose() {
    doc.defaultView.clearInterval(timer);
    for (const name of events) doc.removeEventListener(name,markActive);
    panel.removeEventListener('admin:pagechange',open);
    doc.removeEventListener('visibilitychange',refresh);
    delete panel.dataset.usersBound;
    users.dispose();
  }};

}
if (typeof document !== 'undefined') mountAdminUsers(document);
