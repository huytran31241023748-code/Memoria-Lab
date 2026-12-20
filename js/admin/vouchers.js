import { apiRequest } from '../core/api-client.js';
import { escapeHtml as esc } from '../checkout/summary.js';

const endpoint = 'admin/vouchers';
const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const number = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value);
const date = value => Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat('vi-VN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh'
}).format(new Date(value)) : '—';
const toVietnamInput = iso => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 19);
const ticket = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5Z"/><path d="M9 5v14" stroke-dasharray="2 2"/></svg>';
const labels = { active: 'Đang hoạt động', paused: 'Tạm ngừng', scheduled: 'Chưa hiệu lực', expired: 'Hết hạn', exhausted: 'Đã hết lượt' };
function stateOf(voucher, now) {
  if (voucher.status === 'paused') return 'paused';
  if (Date.parse(voucher.start_at) > now) return 'scheduled';
  if (Date.parse(voucher.end_at) <= now) return 'expired';
  if (voucher.usage_limit != null && voucher.used_count >= voucher.usage_limit) return 'exhausted';
  return 'active';
}
const discount = voucher => voucher.type === 'percent' ? `${number(voucher.value)}%` : money(voucher.value);
const bodyOf = voucher => Object.fromEntries(['code', 'type', 'value', 'min_order', 'max_discount',
  'scope', 'product_ids', 'start_at', 'end_at', 'usage_limit', 'per_user_limit', 'status'].map(key => [key, voucher[key]]));
const badge = state => `<span class="av-badge" data-state="${state}">${labels[state]}</span>`;

const markup = `
  <div class="av-heading"><div>
    <h1 id="admin-vouchers-heading" tabindex="-1">Voucher</h1><p>Quản lý mã giảm giá và điều kiện ưu đãi của Memoria Lab.</p></div>
    <button type="button" class="av-primary" data-voucher-create disabled><span aria-hidden="true">＋</span> Tạo voucher</button></div>
  <div class="av-filters" role="search" aria-label="Bộ lọc voucher">
    <form class="av-search" data-voucher-search-form><label><span class="av-sr">Tìm mã voucher</span><input type="search" data-voucher-search placeholder="Tìm kiếm mã voucher…" maxlength="64"></label><button type="submit" data-voucher-search-apply aria-label="Áp dụng tìm kiếm voucher" title="Tìm kiếm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button></form>
    <label><span class="av-sr">Trạng thái</span><select data-voucher-filter="status"><option value="">Tất cả trạng thái</option><option value="active">Đang hoạt động</option><option value="paused">Tạm ngừng</option><option value="scheduled">Chưa hiệu lực</option><option value="expired">Hết hạn</option><option value="exhausted">Đã hết lượt</option></select></label>
    <label><span class="av-sr">Loại giảm giá</span><select data-voucher-filter="type"><option value="">Loại giảm giá</option><option value="percent">Phần trăm (%)</option><option value="fixed">Số tiền cố định</option></select></label>
    <label><span class="av-sr">Thời gian hiệu lực</span><select data-voucher-filter="period"><option value="">Thời gian hiệu lực</option><option value="current">Trong thời gian áp dụng</option><option value="upcoming">Sắp bắt đầu</option><option value="ended">Đã kết thúc</option></select></label>
    <button type="button" data-voucher-reset>↺ Đặt lại</button>
  </div>
  <p class="av-notice" data-voucher-message role="status" aria-live="polite" hidden></p>
  <div class="av-state" data-voucher-state role="status" aria-live="polite"></div>
  <p class="av-count" data-voucher-count hidden></p>
  <div class="av-cards" data-voucher-cards hidden></div>
  <dialog class="av-dialog" data-voucher-detail-dialog aria-labelledby="av-detail-title"><header><h2 id="av-detail-title">Chi tiết voucher</h2><button type="button" data-voucher-close aria-label="Đóng chi tiết">×</button></header><div class="av-dialog-body" data-voucher-detail-body></div><footer><button type="button" data-voucher-close>Đóng</button><button type="button" class="av-primary" data-voucher-detail-edit>Chỉnh sửa</button></footer></dialog>
  <dialog class="av-dialog" data-voucher-form-dialog aria-labelledby="av-form-title">
    <form data-voucher-form><header><h2 id="av-form-title">Tạo voucher mới</h2><button type="button" data-voucher-close aria-label="Đóng biểu mẫu">×</button></header>
    <div class="av-form-grid av-dialog-body"><p class="av-form-message" data-voucher-form-message role="status" aria-live="polite" hidden></p>
      <label>Mã voucher <span aria-hidden="true">*</span><input name="code" maxlength="64" pattern="[A-Za-z0-9_\\-]{1,64}" placeholder="VD: VELVET20" required><small>Chữ, số, dấu gạch ngang hoặc gạch dưới.</small></label>
      <label>Loại giảm giá<select name="type"><option value="percent">Phần trăm (%)</option><option value="fixed">Số tiền cố định (VNĐ)</option></select></label>
      <label>Giá trị giảm <span aria-hidden="true">*</span><input name="value" type="number" min="0.01" step="0.01" required></label>
      <label>Đơn tối thiểu (VNĐ)<input name="min_order" type="number" min="0" step="1" value="0" required></label>
      <label>Trần giảm (VNĐ)<input name="max_discount" type="number" min="1" step="1" placeholder="Không giới hạn"></label>
      <label>Phạm vi áp dụng<select name="scope"><option value="all">Toàn bộ sản phẩm</option><option value="product">Theo sản phẩm</option></select></label>
      <label class="av-wide" data-voucher-product-field hidden>ID sản phẩm áp dụng<input name="product_ids" placeholder="Ví dụ: 1, 3, 7"><small>Nhập các ID sản phẩm, cách nhau bằng dấu phẩy.</small></label>
      <label>Bắt đầu (giờ Việt Nam) <span aria-hidden="true">*</span><input name="start_at" type="datetime-local" step="1" required></label>
      <label>Kết thúc (giờ Việt Nam) <span aria-hidden="true">*</span><input name="end_at" type="datetime-local" step="1" required></label>
      <label>Giới hạn tổng lượt<input name="usage_limit" type="number" min="1" max="2147483647" step="1" placeholder="Không giới hạn"></label>
      <label>Giới hạn mỗi tài khoản<input name="per_user_limit" type="number" min="1" max="2147483647" step="1" placeholder="Không giới hạn"></label>
      <label>Trạng thái<select name="status"><option value="active">Hoạt động</option><option value="paused">Tạm ngừng</option></select></label>
      <p class="av-form-hint av-wide">Để trống trần giảm và các giới hạn nếu không áp dụng giới hạn. Các trường có * là bắt buộc.</p>
    </div><footer><button type="button" data-voucher-close>Hủy</button><button type="submit" class="av-primary" data-voucher-save>Tạo voucher</button></footer></form>
  </dialog>
  <dialog class="av-dialog av-confirm" data-voucher-confirm-dialog aria-labelledby="av-confirm-title" aria-describedby="av-confirm-copy"><header><h2 id="av-confirm-title"></h2></header><div class="av-dialog-body"><p id="av-confirm-copy"></p><p class="av-form-message" data-voucher-confirm-message role="alert" hidden></p></div><footer><button type="button" data-voucher-close>Hủy</button><button type="button" class="av-primary" data-voucher-confirm>Xác nhận</button></footer></dialog>`;

export function manageAdminVouchers(root, request = apiRequest, now = Date.now) {
  if (!root || root.dataset.mounted === 'true') return;
  root.dataset.mounted = 'true'; root.classList.add('admin-vouchers'); root.innerHTML = markup;
  const doc = root.ownerDocument, panel = root.closest('[data-admin-panel]');
  const $ = selector => root.querySelector(selector), form = $('[data-voucher-form]');
  const field = name => form.elements.namedItem(name);
  const formDialog = $('[data-voucher-form-dialog]'), detailDialog = $('[data-voucher-detail-dialog]'), confirmDialog = $('[data-voucher-confirm-dialog]');
  const filters = { status: '', type: '', period: '' };
  let vouchers = [], editingId = null, detailId = null, pending = null, busy = false, loaded = false, allowed = false, generation = 0, opener;
  function report(target, text, error = false) {
    target.textContent = text; target.hidden = !text; target.setAttribute('role', error ? 'alert' : 'status');
  }
  function notice(text, error = false) { report($('[data-voucher-message]'), text, error); }
  function setState(title, copy = '', action = '') {
    $('[data-voucher-cards]').hidden = true; $('[data-voucher-count]').hidden = true;
    const state = $('[data-voucher-state]'); state.hidden = false;
    state.innerHTML = `<span class="av-state-icon">${ticket}</span><h2>${esc(title)}</h2><p>${esc(copy)}</p>${action}`;
  }
  function closeDialog(dialog, restore = true) {
    if (dialog.open) dialog.close();
    if (restore) (opener?.isConnected ? opener : $('[data-voucher-create]')).focus();
  }
  function openDialog(dialog) {
    opener = doc.activeElement;
    root.querySelectorAll('details[open]').forEach(el => { el.open = false; });
    dialog.showModal();
  }
  function denied(error) {
    if (![401, 403].includes(error.status) && error.code !== 'FORBIDDEN') return false;
    allowed = false; vouchers = []; loaded = false; $('[data-voucher-create]').disabled = true;
    root.querySelectorAll('dialog[open]').forEach(dialog => closeDialog(dialog, false));
    $('[data-voucher-cards]').replaceChildren();
    setState('Không có quyền quản lý voucher', 'Vui lòng đăng nhập bằng tài khoản Admin.');
    return true;
  }
  function render() {
    const current = now(), query = $('[data-voucher-search]').value.trim().toLocaleUpperCase('vi-VN');
    const rows = vouchers.filter(v => (!query || v.code.toLocaleUpperCase('vi-VN').includes(query)) &&
      (!filters.status || stateOf(v, current) === filters.status) && (!filters.type || v.type === filters.type) &&
      (!filters.period || (filters.period === 'current' ? Date.parse(v.start_at) <= current && Date.parse(v.end_at) > current :
        filters.period === 'upcoming' ? Date.parse(v.start_at) > current : Date.parse(v.end_at) <= current)));
    if (!rows.length) {
      $('[data-voucher-cards]').replaceChildren();
      setState(vouchers.length ? 'Không tìm thấy voucher phù hợp' : 'Chưa có voucher nào',
        vouchers.length ? 'Thử thay đổi từ khóa hoặc bộ lọc để tìm voucher.' : 'Tạo mã giảm giá đầu tiên cho khách hàng của Memoria Lab.',
        vouchers.length ? '<button type="button" data-voucher-reset>Xóa bộ lọc</button>' : '<button type="button" class="av-primary" data-voucher-create>＋ Tạo voucher</button>');
      return;
    }
    $('[data-voucher-state]').hidden = true; $('[data-voucher-cards]').hidden = false;
    $('[data-voucher-count]').hidden = false; $('[data-voucher-count]').textContent = `${rows.length} / ${vouchers.length} voucher`;
    $('[data-voucher-cards]').innerHTML = rows.map(v => {
      const status = stateOf(v, current), used = Number(v.used_count) || 0;
      const ratio = v.usage_limit == null ? null : Math.min(100, Math.max(0, used / v.usage_limit * 100));
      return `<article class="av-card" data-voucher-card="${v.voucher_id}" data-state="${status}">
        <div class="av-card-top"><span class="av-ticket">${ticket}</span><div class="av-code"><h2>${esc(v.code)}</h2><p>${v.scope === 'all' ? 'Áp dụng toàn bộ sản phẩm' : 'Ưu đãi theo sản phẩm'}</p></div>
          <button type="button" class="av-switch" role="switch" aria-checked="${v.status === 'active'}" aria-label="${v.status === 'active' ? 'Tạm ngừng' : 'Kích hoạt'} ${esc(v.code)}" data-voucher-toggle="${v.voucher_id}"><span></span></button></div>
        <div class="av-offer"><strong>Giảm ${esc(discount(v))}</strong>${v.max_discount == null ? '' : `<small>Tối đa ${esc(money(v.max_discount))}</small>`}</div>
        <p class="av-minimum">Cho đơn hàng từ ${esc(money(v.min_order))}</p>
        <div class="av-usage-label"><span>Lượt sử dụng</span><strong>${number(used)} / ${v.usage_limit == null ? 'Không giới hạn' : `${number(v.usage_limit)} lượt`}</strong></div>
        ${ratio == null ? '<div class="av-unlimited">Không giới hạn tổng lượt</div>' : `<div class="av-progress" role="progressbar" aria-label="Lượt sử dụng ${esc(v.code)}" aria-valuemin="0" aria-valuemax="${v.usage_limit}" aria-valuenow="${Math.min(used, v.usage_limit)}"><span style="width:${ratio}%"></span></div>`}
        <div class="av-card-period"><span>${esc(date(v.start_at))}<br>– ${esc(date(v.end_at))}</span>${badge(status)}</div>
        <footer><button type="button" data-voucher-detail="${v.voucher_id}">Chi tiết</button><details class="av-more"><summary aria-label="Thao tác với ${esc(v.code)}">⋮</summary><div><button type="button" data-voucher-edit="${v.voucher_id}">Chỉnh sửa</button><button type="button" data-voucher-toggle="${v.voucher_id}">${v.status === 'active' ? 'Tạm ngừng' : 'Kích hoạt'}</button><button type="button" class="av-danger-text" data-voucher-delete="${v.voucher_id}">Xóa voucher</button></div></details></footer></article>`;
    }).join('');
  }
  async function load() {
    if (busy) return;
    const current = ++generation;
    loaded = false; allowed = false; $('[data-voucher-create]').disabled = true;
    root.setAttribute('aria-busy', 'true');
    setState('Đang tải danh sách voucher…');
    $('[data-voucher-state]').insertAdjacentHTML('beforeend', `<div class="av-skeletons" aria-hidden="true">${'<div><i></i><i></i><i></i></div>'.repeat(3)}</div>`);
    try {
      const result = await request(endpoint, { cache: 'no-store' });
      if (current !== generation || panel?.hidden) return;
      if (!Array.isArray(result?.data)) throw Error('Danh sách voucher không hợp lệ.');
      vouchers = result.data; loaded = true; allowed = true; $('[data-voucher-create]').disabled = false; render();
    } catch (error) {
      if (current !== generation || panel?.hidden) return;
      loaded = false;
      if (!denied(error)) setState('Không thể tải danh sách voucher', 'Không tải được dữ liệu. Vui lòng thử lại.', '<button type="button" class="av-primary" data-voucher-retry>Thử lại</button>');
    } finally { if (current === generation) root.removeAttribute('aria-busy'); }
  }
  function syncFields() {
    const products = field('scope').value === 'product', fixed = field('type').value === 'fixed';
    $('[data-voucher-product-field]').hidden = !products; field('product_ids').required = products;
    field('value').min = fixed ? '1' : '0.01'; field('value').step = fixed ? '1' : '0.01';
    field('value').max = fixed ? '' : '100';
  }
  function openForm(voucher) {
    if (busy || !allowed) return;
    closeDialog(detailDialog, false); editingId = voucher?.voucher_id ?? null; form.reset();
    form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
    report($('[data-voucher-form-message]'), '');
    $('#av-form-title').textContent = voucher ? `Chỉnh sửa ${voucher.code}` : 'Tạo voucher mới';
    form.querySelector('header [data-voucher-close]').hidden = Boolean(voucher);
    $('[data-voucher-save]').textContent = voucher ? 'Lưu thay đổi' : 'Tạo voucher';
    if (voucher) {
      for (const name of ['code', 'type', 'value', 'min_order', 'max_discount', 'scope', 'usage_limit', 'per_user_limit', 'status']) field(name).value = voucher[name] ?? '';
      field('start_at').value = toVietnamInput(voucher.start_at); field('end_at').value = toVietnamInput(voucher.end_at);
      field('product_ids').value = voucher.product_ids.join(', ');
    }
    syncFields(); openDialog(formDialog); field('code').focus();
  }
  function openDetail(v) {
    if (busy || !allowed) return;
    detailId = v.voucher_id;
    const rows = [
      ['Đơn tối thiểu', money(v.min_order)], ['Trần giảm', v.max_discount == null ? 'Không giới hạn' : money(v.max_discount)],
      ['Thời gian hiệu lực', `${date(v.start_at)} – ${date(v.end_at)} (giờ Việt Nam)`],
      ['Phạm vi áp dụng', v.scope === 'all' ? 'Toàn bộ sản phẩm' : `Sản phẩm ID: ${v.product_ids.join(', ')}`],
      ['Giới hạn mỗi tài khoản', v.per_user_limit == null ? 'Không giới hạn' : `${number(v.per_user_limit)} lượt`],
      ['Lượt còn lại', v.remaining_count == null ? 'Không giới hạn' : `${number(v.remaining_count)} lượt`],
      ['Thiết lập trạng thái', v.status === 'active' ? 'Hoạt động' : 'Tạm ngừng']
    ];
    $('[data-voucher-detail-body]').innerHTML = `<div class="av-detail-heading"><h3>${esc(v.code)}</h3>${badge(stateOf(v, now()))}</div>
      <div class="av-detail-stats"><div><span>Giá trị giảm</span><strong>${esc(discount(v))}</strong></div><div><span>Lượt sử dụng</span><strong>${number(v.used_count)} / ${v.usage_limit == null ? 'Không giới hạn' : number(v.usage_limit)}</strong></div></div>
      <dl class="av-meta">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <p class="av-detail-note">Lượt sử dụng bao gồm lượt đã dùng và lượt đang được giữ cho đơn hàng.</p>`;
    openDialog(detailDialog);
  }
  // Chọn thông điệp xác nhận và đường dẫn cập nhật theo thao tác xóa, tạm dừng hoặc kích hoạt voucher.
  function ask(v, operation) {
    if (busy || !allowed) return;
    const deleting = operation === 'delete', pausing = v.status === 'active';
    const label = deleting ? 'Xóa voucher' : pausing ? 'Tạm ngừng voucher' : 'Kích hoạt voucher';
    $('#av-confirm-title').textContent = `${label}?`;
    $('#av-confirm-copy').textContent = deleting ? `Xóa mã ${v.code}? Chỉ xóa được voucher chưa phát sinh sử dụng. Thao tác này không thể hoàn tác.` :
      pausing ? `Khách hàng sẽ không thể áp dụng mã ${v.code} khi bị tạm ngừng.` : `Cho phép áp dụng mã ${v.code} khi đáp ứng thời gian, lượt dùng và điều kiện của voucher.`;
    report($('[data-voucher-confirm-message]'), ''); $('[data-voucher-confirm]').textContent = deleting ? 'Xóa voucher' : pausing ? 'Tạm ngừng' : 'Kích hoạt';
    pending = deleting ? { resource: `${endpoint}/${v.voucher_id}`, options: { method: 'DELETE' }, message: `Đã xóa ${v.code}.` } :
      pausing ? { resource: `${endpoint}/${v.voucher_id}/pause`, options: { method: 'PATCH' }, message: `Đã tạm ngừng ${v.code}.` } :
        { resource: `${endpoint}/${v.voucher_id}`, options: { method: 'PUT', body: JSON.stringify({ ...bodyOf(v), status: 'active' }) }, message: `Đã kích hoạt ${v.code}.` };
    openDialog(confirmDialog); confirmDialog.querySelector('[data-voucher-close]').focus();
  }
  // Giờ nhập theo múi giờ Việt Nam rồi chuyển sang ISO. Phạm vi toàn bộ sản phẩm gửi danh sách rỗng. Phạm vi theo sản phẩm phải có ID hợp lệ.
  function getBody() {
    const optional = name => field(name).value === '' ? null : Number(field(name).value);
    const products = field('scope').value === 'product' ? field('product_ids').value.split(',').map(id => id.trim()) : [];
    if (products.some(id => !/^[1-9]\d*$/.test(id) || Number(id) > 2147483647)) {
      field('product_ids').setAttribute('aria-invalid', 'true'); field('product_ids').focus();
      throw Error('Nhập ID sản phẩm dương, tối đa 2147483647, cách nhau bằng dấu phẩy.');
    }
    const start = new Date(`${field('start_at').value}+07:00`), end = new Date(`${field('end_at').value}+07:00`);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      field('end_at').setAttribute('aria-invalid', 'true'); field('end_at').focus();
      throw Error('Thời điểm kết thúc phải sau thời điểm bắt đầu.');
    }
    return { code: field('code').value.trim(), type: field('type').value, value: Number(field('value').value),
      min_order: Number(field('min_order').value), max_discount: optional('max_discount'), scope: field('scope').value,
      product_ids: [...new Set(products.map(Number))], start_at: start.toISOString(), end_at: end.toISOString(),
      usage_limit: optional('usage_limit'), per_user_limit: optional('per_user_limit'), status: field('status').value };
  }
  // Chờ kết quả ghi trước khi đóng hộp thoại. Lỗi giữ nguyên nội dung hiện tại để người quản trị sửa hoặc thử lại.
  async function mutate(resource, options, successMessage, dialog) {
    if (busy || !allowed) return;
    busy = true; root.setAttribute('aria-busy', 'true');
    const message = dialog === formDialog ? $('[data-voucher-form-message]') : $('[data-voucher-confirm-message]');
    root.querySelectorAll('button, input, select').forEach(el => { el.disabled = true; });
    report(message, 'Đang xử lý…'); notice('');
    try {
      await request(resource, options);
      closeDialog(dialog, false); notice(successMessage);
      // Nếu làm mới thất bại, chỉ thử đọc lại để tránh gửi lặp thao tác ghi đã thành công.
      loaded = false; busy = false;
      if (!panel?.hidden) { await load(); (opener?.isConnected ? opener : $('[data-voucher-create]')).focus(); }
    } catch (error) {
      if (!denied(error) && !panel?.hidden) {
        report(message, error.message || 'Không thể lưu thay đổi. Vui lòng thử lại.', true);
        if (dialog === formDialog && error.code === 'VOUCHER_CODE_EXISTS') field('code').setAttribute('aria-invalid', 'true');
      }
    } finally {
      busy = false; root.removeAttribute('aria-busy');
      root.querySelectorAll('button, input, select').forEach(el => { el.disabled = false; });
      root.querySelectorAll('[data-voucher-create]').forEach(el => { el.disabled = !allowed; });
    }
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || busy) { if (busy) event.preventDefault(); return; }
    const keys = button.dataset, get = id => vouchers.find(v => String(v.voucher_id) === id);
    if ('voucherCreate' in keys) openForm();
    if ('voucherEdit' in keys && get(keys.voucherEdit)) openForm(get(keys.voucherEdit));
    if ('voucherDetail' in keys && get(keys.voucherDetail)) openDetail(get(keys.voucherDetail));
    if ('voucherDetailEdit' in keys) openForm(vouchers.find(v => v.voucher_id === detailId));
    if ('voucherToggle' in keys && get(keys.voucherToggle)) ask(get(keys.voucherToggle), 'toggle');
    if ('voucherDelete' in keys && get(keys.voucherDelete)) ask(get(keys.voucherDelete), 'delete');
    if ('voucherConfirm' in keys && pending) void mutate(pending.resource, pending.options, pending.message, confirmDialog);
    if ('voucherClose' in keys) closeDialog(button.closest('dialog'));
    if ('voucherRetry' in keys) void load();
    if ('voucherReset' in keys) {
      $('[data-voucher-search]').value = ''; root.querySelectorAll('[data-voucher-filter]').forEach(el => { el.value = ''; });
      Object.assign(filters, { status: '', type: '', period: '' }); if (loaded) render();
    }
  });
  root.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('cancel', event => { event.preventDefault(); if (!busy) closeDialog(dialog); });
  });
  root.querySelectorAll('[data-voucher-filter]').forEach(el => el.addEventListener('change', () => {
    filters[el.dataset.voucherFilter] = el.value; if (loaded && !busy) render();
  }));
  $('[data-voucher-search]').addEventListener('input', () => { if (loaded && !busy) render(); });
  $('[data-voucher-search-form]').addEventListener('submit', event => {
    event.preventDefault(); if (loaded && !busy) render();
  });
  form.addEventListener('input', event => event.target.removeAttribute('aria-invalid'));
  field('scope').addEventListener('change', syncFields); field('type').addEventListener('change', syncFields);
  form.addEventListener('submit', event => {
    event.preventDefault(); if (busy || !allowed || !form.reportValidity()) return;
    try {
      const body = getBody();
      void mutate(editingId == null ? endpoint : `${endpoint}/${editingId}`, {
        method: editingId == null ? 'POST' : 'PUT', body: JSON.stringify(body)
      }, `Đã lưu voucher ${body.code}.`, formDialog);
    } catch (error) { report($('[data-voucher-form-message]'), error.message, true); }
  });
  panel?.addEventListener('admin:pagechange', () => {
    if (panel.hidden) {
      generation++; root.removeAttribute('aria-busy');
      root.querySelectorAll('dialog[open]').forEach(dialog => closeDialog(dialog, false));
    } else if (!busy) void load();
  });
  if (!panel?.hidden) void load();
}

if (typeof document !== 'undefined') manageAdminVouchers(document.querySelector('#admin-vouchers-content'));
