import { apiRequest } from "../core/api-client.js";

const topics = { product: "Tư vấn sản phẩm", order: "Hỗ trợ đơn hàng", feedback: "Góp ý website", other: "Khác" };
const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const mounted = new WeakMap();
const PAGE_SIZE = 6;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const icon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const icons = {
  mail: icon('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>'),
  clock: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'),
  check: icon('<path d="m7 12 3 3 9-10"/><path d="M21 12a9 9 0 1 1-5-8"/>'),
  refresh: icon('<path d="M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5M4 16a8 8 0 0 0 14 3l3-3m0 5v-5h-5"/>'),
};
const initials = name => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? [Array.from(parts[0])[0], Array.from(parts.at(-1))[0]].join('') : Array.from(parts[0] || 'K')[0]).toLocaleUpperCase('vi-VN');
};
const stamp = value => value && Number.isFinite(Date.parse(value)) ? date.format(new Date(value)) : 'Chưa có thời gian';
const statusLabel = status => status === 'resolved' ? 'Đã xử lý' : 'Chưa xử lý';
const badge = item => `<span class="ac-badge" data-state="${item.status}">${statusLabel(item.status)}</span>`;
const layout = `<section class="ac-stats" aria-label="Thống kê yêu cầu liên hệ">
  ${[['total','Tổng yêu cầu','mail'],['new','Chưa xử lý','clock'],['resolved','Đã xử lý','check']].map(([key,label,glyph]) => `<article class="ac-stat" data-tone="${key}"><span class="ac-stat-icon">${icons[glyph]}</span><span>${label}</span><strong data-contact-stat="${key}">—</strong></article>`).join('')}
  </section><p class="ac-summary-note" data-contact-summary-note role="status">Đang chờ dữ liệu yêu cầu.</p>
  <div class="ac-toolbar" role="group" aria-label="Bộ lọc yêu cầu liên hệ">
    <label><span class="ac-sr-only">Trạng thái yêu cầu</span><select data-contact-status><option value="">Tất cả trạng thái</option><option value="new">Chưa xử lý</option><option value="resolved">Đã xử lý</option></select></label>
    <label><span class="ac-sr-only">Chủ đề yêu cầu</span><select data-contact-topic><option value="">Tất cả chủ đề</option>${Object.entries(topics).map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
    <button type="button" class="ac-refresh" data-contact-refresh>${icons.refresh}<span>Làm mới</span></button>
    <a href="./login.html" class="ac-login" data-contact-login hidden>Đăng nhập</a>
  </div>
  <div class="ac-workspace">
    <section class="ac-list-panel" aria-labelledby="ac-list-title">
      <header class="ac-list-heading"><h2 id="ac-list-title">Danh sách yêu cầu</h2><span data-contact-list-count>—</span></header>
      <div class="ac-list" data-contact-list aria-live="polite"></div>
      <nav class="ac-pagination" data-contact-pagination aria-label="Phân trang yêu cầu liên hệ" hidden><span data-contact-range></span><div><button type="button" data-contact-prev aria-label="Trang trước">‹</button><span data-contact-pages></span><button type="button" data-contact-next aria-label="Trang sau">›</button></div></nav>
    </section>
    <section class="ac-detail" data-contact-detail aria-label="Chi tiết yêu cầu"></section>
  </div>
  <div class="ac-toast" data-contact-toast role="status" aria-live="polite" hidden></div>`;

// API phân trang bằng cursor và chưa trả tổng số hoặc lọc chủ đề.
// Chỉ dựng thống kê sau khi đã đọc hết các trang, tức khi next_before là null.
export function mountAdminContacts(root, request = apiRequest) {
  if (!root) return null;
  if (mounted.has(root)) return mounted.get(root);
  const document = root.ownerDocument, view = document.defaultView;
  const $ = selector => root.querySelector(selector);
  root.classList.add('admin-contacts');root.innerHTML = layout;
  let records = [], selectedId = null, page = 1, complete = false, busy = false;
  let generation = 0, controller, disposed = false, toastTimer;
  const current = () => records.find(item => item.contact_id === selectedId);
  const filtered = () => records.filter(item => (!$('[data-contact-status]').value || item.status === $('[data-contact-status]').value) && (!$('[data-contact-topic]').value || item.topic === $('[data-contact-topic]').value));

  function controls() {
    root.querySelectorAll('.ac-toolbar select,.ac-toolbar button,.ac-pagination button,[data-contact-select],[data-contact-action]').forEach(node => { node.disabled = busy; });
    if (!busy) {
      $('[data-contact-prev]').disabled = page <= 1;
      $('[data-contact-next]').disabled = page * PAGE_SIZE >= filtered().length;
    }
    $('[data-contact-detail]').setAttribute('aria-busy', String(busy));
  }
  function statistics() {
    const total = complete ? records.length : '—';
    const resolved = records.filter(item => item.status === 'resolved').length;
    for (const [key,value] of Object.entries({ total, new:complete ? records.length - resolved : '—', resolved:complete ? resolved : '—' })) $(`[data-contact-stat="${key}"]`).textContent = String(value);
    $('[data-contact-summary-note]').textContent = complete ? 'Thống kê toàn bộ yêu cầu, không thay đổi theo bộ lọc.' : 'Chưa có thống kê đầy đủ.';
  }
  function hideToast() {
    view.clearTimeout(toastTimer);$('[data-contact-toast]').hidden = true;$('[data-contact-toast]').textContent = '';
  }
  function toast(text) {
    hideToast();const node = $('[data-contact-toast]');node.textContent = text;node.hidden = false;
    toastTimer = view.setTimeout(hideToast, 5000);
  }
  function detail(animate = false) {
    const item = current(), box = $('[data-contact-detail]');
    if (!item) {box.innerHTML = '<div class="ac-detail-placeholder"><span class="ac-placeholder-icon">' + icons.mail + '</span><h2>Chi tiết yêu cầu</h2><p>Chọn một yêu cầu để xem thông tin.</p></div>';return;}
    box.innerHTML = `<div class="ac-detail-content">
      <button type="button" class="ac-back" data-contact-back>← Danh sách yêu cầu</button>
      <header class="ac-detail-heading"><div><h2 tabindex="-1" data-contact-detail-heading>Chi tiết yêu cầu</h2><p>#${item.contact_id} · ${esc(topics[item.topic])}</p></div>${badge(item)}</header>
      <div class="ac-person"><span class="ac-avatar" aria-hidden="true">${esc(initials(item.full_name))}</span><div><h3>${esc(item.full_name || 'Khách hàng')}</h3><time>${esc(stamp(item.created_at))}</time></div></div>
      <dl class="ac-meta">${[['Email',item.email],['Điện thoại',item.phone],['Mã đơn',item.order_code],['Chủ đề',topics[item.topic]]].map(([label,value]) => `<div><dt>${label}</dt><dd>${esc(value || 'Không cung cấp')}</dd></div>`).join('')}</dl>
      <section class="ac-message-section" aria-label="Nội dung yêu cầu"><h3>Nội dung yêu cầu</h3><p class="ac-message" tabindex="0">${esc(item.message)}</p></section>
      <div class="ac-detail-actions"><p class="ac-action-notice" data-contact-action-notice role="alert" hidden></p><button type="button" class="ac-primary" data-contact-action>${icons.check}<span>${item.status === 'new' ? 'Đánh dấu đã xử lý' : 'Mở lại yêu cầu'}</span></button></div>
    </div>`;
    if (animate) {
      const content = box.firstElementChild;content.classList.add('ac-detail-enter');
      content.addEventListener('animationend', () => content.classList.remove('ac-detail-enter'), {once:true});
    }
  }
  function render(animateDetail = false) {
    const items = filtered(), pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    page = Math.min(page, pages);
    const shown = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    if (!shown.some(item => item.contact_id === selectedId)) selectedId = shown[0]?.contact_id ?? null;
    $('[data-contact-list-count]').textContent = `${items.length} yêu cầu`;
    $('[data-contact-list]').innerHTML = shown.length ? shown.map(item => `<button type="button" class="ac-card" data-contact-select="${item.contact_id}" aria-pressed="${item.contact_id === selectedId}">
      <span class="ac-avatar" aria-hidden="true">${esc(initials(item.full_name))}</span><span class="ac-card-identity"><strong>${esc(item.full_name || 'Khách hàng')}</strong><span>#${item.contact_id} · ${esc(topics[item.topic])}</span></span><span class="ac-card-meta"><time>${esc(stamp(item.created_at))}</time>${badge(item)}</span><span class="ac-chevron" aria-hidden="true">›</span></button>`).join('') : `<div class="ac-state"><span class="ac-placeholder-icon">${icons.mail}</span><p>${records.length ? 'Không có yêu cầu phù hợp với bộ lọc.' : 'Chưa có yêu cầu liên hệ.'}</p></div>`;
    $('[data-contact-pagination]').hidden = !items.length;
    $('[data-contact-range]').textContent = items.length ? `Hiển thị ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE,items.length)} của ${items.length} yêu cầu` : '';
    const first = Math.min(Math.max(1,page - 2),Math.max(1,pages - 4));
    $('[data-contact-pages]').innerHTML = Array.from({length:Math.min(5,pages)},(_,i) => first+i).map(n => `<button type="button" data-contact-page="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join('');
    if (!items.length) root.classList.remove('ac-detail-open');
    detail(animateDetail);controls();
  }
  function state(text, retry = false, isLoading = false) {
    records = [];selectedId = null;complete = false;root.classList.remove('ac-detail-open');
    statistics();$('[data-contact-list-count]').textContent = '—';$('[data-contact-pagination]').hidden = true;
    $('[data-contact-list]').innerHTML = `<div class="ac-state ${isLoading ? 'ac-loading' : ''}" role="${retry ? 'alert' : 'status'}"><span class="ac-placeholder-icon">${icons.mail}</span><p>${esc(text)}</p>${retry ? '<button type="button" data-contact-retry>Thử lại</button>' : ''}</div>`;
    detail();controls();
  }
  function accessError(error, fallback) {
    if ([401,403].includes(error.status)) {
      hideToast();$('[data-contact-login]').hidden = error.status !== 401;
      state(error.status === 401 ? 'Đăng nhập tài khoản quản trị để xem yêu cầu.' : 'Tài khoản này không có quyền xem yêu cầu liên hệ.', true);
    } else state(fallback, true);
  }
  // Hủy lượt đọc cũ khi nạp lại hộp thư. Chỉ áp dụng phản hồi còn cùng mã lượt tải và panel vẫn đang mở.
  async function load() {
    if (busy || disposed) return;
    const version = ++generation;controller?.abort();controller = new AbortController();
    const signal = controller.signal;
    hideToast();$('[data-contact-login]').hidden = true;
    state('Đang tải yêu cầu…', false, true);root.setAttribute('aria-busy','true');
    try {
      let before = null;const collected = new Map();
      do {
        const query = new URLSearchParams();if (before !== null) query.set('before',String(before));
        const response = await request(`admin/contacts${query.size ? '?' + query : ''}`, {signal,cache:'no-store'});
        if (signal.aborted || disposed || version !== generation) return;
        const data = response?.data;
        if (!response?.success || !Array.isArray(data?.items) || !Object.hasOwn(data,'next_before')) throw Error('INVALID_CONTACT_RESPONSE');
        for (const item of data.items) {
          if (!Number.isSafeInteger(item.contact_id) || item.contact_id < 1 || (before !== null && item.contact_id >= before) || collected.has(item.contact_id) || !['new','resolved'].includes(item.status) || !Object.hasOwn(topics,item.topic)) throw Error('INVALID_CONTACT_PAGE');
          collected.set(item.contact_id,{...item});
        }
        const next = data.next_before;
        if (next !== null && (!Number.isSafeInteger(next) || next < 1 || !data.items.length || next !== data.items.at(-1).contact_id || (before !== null && next >= before))) throw Error('INVALID_CONTACT_CURSOR');
        before = next;
      } while (before !== null);
      records = [...collected.values()];complete = true;page = 1;statistics();render();
    } catch (error) {
      if (!signal.aborted && !disposed && version === generation) accessError(error,'Chưa tải được yêu cầu liên hệ. Chọn Làm mới hoặc Thử lại.');
    } finally {
      if (!disposed && version === generation) root.removeAttribute('aria-busy');
    }
  }
  // Chỉ đổi dòng và số liệu tổng sau khi phản hồi xác nhận đúng yêu cầu. Sau đó áp lại bộ lọc đang dùng.
  async function updateStatus() {
    const item = current();if (!item || busy || !complete) return;
    const version = generation, next = item.status === 'new' ? 'resolved' : 'new';
    busy = true;controls();hideToast();
    $('[data-contact-action] span').textContent = 'Đang cập nhật…';
    try {
      const response = await request(`admin/contacts/${item.contact_id}/status`, {method:'PATCH',body:JSON.stringify({status:next})});
      if (disposed || version !== generation) return;
      if (!response?.success || response.data?.contact_id !== item.contact_id || response.data?.status !== next) throw Error('CONTACT_UPDATE_MISMATCH');
      Object.assign(item,{status:next,resolved_at:response.data.resolved_at ?? null});
      statistics();render();toast(next === 'resolved' ? `Yêu cầu #${item.contact_id} đã được đánh dấu đã xử lý.` : `Đã mở lại yêu cầu #${item.contact_id}.`);
    } catch (error) {
      if (disposed || version !== generation) return;
      if ([401,403].includes(error.status)) accessError(error);
      else {const message = $('[data-contact-action-notice]');message.textContent = 'Chưa cập nhật được trạng thái. Vui lòng thử lại.';message.hidden = false;$('[data-contact-action] span').textContent = item.status === 'new' ? 'Đánh dấu đã xử lý' : 'Mở lại yêu cầu';}
    } finally {if (!disposed && version === generation) {busy = false;controls();}}
  }
  function click(event) {
    const button = event.target.closest('button');if (!button || button.disabled || busy) return;
    if (button.hasAttribute('data-contact-select')) {
      selectedId = Number(button.dataset.contactSelect);root.classList.add('ac-detail-open');render(true);$('[data-contact-detail-heading]')?.focus();
    } else if (button.hasAttribute('data-contact-back')) {
      root.classList.remove('ac-detail-open');$(`[data-contact-select="${selectedId}"]`)?.focus();
    } else if (button.hasAttribute('data-contact-action')) updateStatus();
    else if (button.matches('[data-contact-refresh],[data-contact-retry]')) load();
    else if (button.matches('[data-contact-prev],[data-contact-next],[data-contact-page]')) {
      page = button.hasAttribute('data-contact-page') ? Number(button.dataset.contactPage) : page + (button.hasAttribute('data-contact-next') ? 1 : -1);
      render();
    }
  }
  function change(event) {
    if (!busy && event.target.matches('[data-contact-status],[data-contact-topic]')) {page = 1;root.classList.remove('ac-detail-open');if (complete) render();}
  }
  function activate() {
    if (view.location.hash === '#contacts') return load();
    generation++;controller?.abort();root.removeAttribute('aria-busy');busy = false;hideToast();$('[data-contact-login]').hidden = true;state('Mở Yêu cầu liên hệ để xem dữ liệu.');
  }
  const pageshow = event => {if (event.persisted) activate();};
  root.addEventListener('click',click);root.addEventListener('change',change);
  view.addEventListener('hashchange',activate);view.addEventListener('pageshow',pageshow);
  const app = {load,ready:null,dispose() {disposed = true;generation++;controller?.abort();hideToast();root.removeEventListener('click',click);root.removeEventListener('change',change);view.removeEventListener('hashchange',activate);view.removeEventListener('pageshow',pageshow);mounted.delete(root);root.replaceChildren();}};
  mounted.set(root,app);app.ready = activate();return app;
}

const root = typeof document === 'undefined' ? null : document.querySelector('#admin-contacts-content');
if (root) mountAdminContacts(root);
