// Điều phối danh sách và chi tiết sản xuất; chỉ bật tải khi hợp đồng file xác nhận đúng dòng/thành phần.
import { apiRequest } from '../core/api-client.js';
import { escapeHtml as esc } from '../checkout/summary.js';
import { resolvePrintFile } from './print-files.js';

const date = value => value && Number.isFinite(Date.parse(value))
  ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value)) : '—';
const badge = (label, tone) => `<span class="ap-badge" data-tone="${esc(tone)}">${esc(label)}</span>`;
const statuses = item => `${badge(item.payment_label, item.payment_status)} ${badge(item.file_label, item.file_status)} ${badge(item.production_label, item.production_status)}`;
const statusFields = item => `<dl class="ap-status-fields" aria-label="Trạng thái công việc">${[
  ['Thanh toán', item.payment_label, item.payment_status],
  ['File in', item.file_label, item.file_status],
  ['Sản xuất', item.production_label, item.production_status]
].map(([label, value, tone]) => `<div><dt>${label}</dt><dd>${badge(value, tone)}</dd></div>`).join('')}</dl>`;
const fileSize = value => {
  const bytes = Number(value);
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return 'Chưa có thông tin';
  const unit = bytes >= 1_000_000 ? 1_000_000 : bytes >= 1_000 ? 1_000 : 1;
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(bytes / unit)} ${unit === 1_000_000 ? 'MB' : unit === 1_000 ? 'KB' : 'byte'}`;
};
const picture = item => item.preview_url ? `<img src="${esc(item.preview_url)}" alt="Ảnh xem trước ${esc(item.design_code || 'thiết kế')}" loading="lazy">` : '<span class="ap-no-preview">Chưa có ảnh xem trước</span>';
const identity = item => `${item.order_item_id}:${item.component_no ?? 0}`;
const detailPath = item => `admin/orders/${item.order_id}/print/detail?item_id=${item.order_item_id}${item.component_no == null ? '' : `&component_no=${item.component_no}`}`;
const downloadButton = item => `<button type="button" class="ap-primary" data-print-download ${item.download_enabled ? '' : 'disabled'}>Tải file sản xuất</button>
  ${item.download_reason ? `<p class="ap-lock" role="note">${esc(item.download_reason)}</p>` : ''}`;
const markup = `<div class="ap-heading"><div><h1 id="admin-print-heading" tabindex="-1">Thiết kế và file sản xuất</h1><p>Theo dõi file và trạng thái sản xuất theo phiên bản đã mua.</p></div></div>
 <div class="ap-stats" aria-label="Tổng quan công việc">
  <div><span>Tổng công việc</span><strong data-print-stat="total">—</strong></div><div><span>Chờ sản xuất</span><strong data-print-stat="waiting">—</strong></div>
  <div><span>Đang sản xuất</span><strong data-print-stat="in_production">—</strong></div><div><span>File cần xử lý</span><strong data-print-stat="file_errors">—</strong></div></div>
 <div data-print-list><div class="ap-toolbar"><div class="ap-tabs" role="group" aria-label="Lọc nhanh">
  <button type="button" data-print-tab="" aria-pressed="true">Tất cả</button><button type="button" data-print-tab="approved" aria-pressed="false">Chờ xử lý</button>
  <button type="button" data-print-tab="in_production" aria-pressed="false">Đang sản xuất</button><button type="button" data-print-tab="completed" aria-pressed="false">Hoàn tất</button>
  <button type="button" data-print-tab="error" aria-pressed="false">File lỗi</button></div>
  <form class="ap-search" data-print-search-form role="search"><input type="search" data-print-search maxlength="200" aria-label="Tìm mã đơn, mã thiết kế, sản phẩm" placeholder="Tìm mã đơn, mã thiết kế, sản phẩm…"><button type="submit" class="ap-search-submit" aria-label="Tìm kiếm công việc" title="Tìm kiếm"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></form>
  <button type="button" data-print-filter-toggle aria-expanded="false">☷ Bộ lọc</button></div>
 <form class="ap-filters" data-print-filters hidden><label>File<select name="file_status"><option value="">Tất cả</option><option value="ready">Sẵn sàng</option><option value="missing">Chưa có file</option><option value="processing">Đang xử lý</option><option value="error">File lỗi</option><option value="blocked">Chờ PNG có QR</option></select></label>
  <label>Sản xuất<select name="production_status"><option value="">Tất cả</option><option value="approved">Chờ sản xuất</option><option value="in_production">Đang sản xuất</option><option value="handed_over">Đang giao hàng</option><option value="completed">Hoàn thành</option><option value="cancelled">Đã hủy</option></select></label>
  <label>Thanh toán<select name="payment_status"><option value="">Tất cả</option><option value="paid">Đã thanh toán</option><option value="unpaid">Chưa thanh toán</option><option value="needs_review">Đang đối soát</option><option value="refunded">Đã hoàn tiền</option><option value="refund_requested">Yêu cầu hoàn tiền</option></select></label>
  <button type="button" data-print-reset>Xóa bộ lọc</button><button type="submit" class="ap-primary">Áp dụng</button></form>
 <div data-print-state class="ap-state" role="status" aria-live="polite"></div>
 <div data-print-results hidden></div><div class="ap-pager" data-print-pager hidden><span data-print-count></span><div><button type="button" data-print-page="prev">Trước</button><span data-print-page-label></span><button type="button" data-print-page="next">Sau</button></div></div></div>
 <section data-print-detail class="ap-detail" hidden aria-label="Chi tiết kỹ thuật"></section>
 <p data-print-notice role="status" aria-live="polite" hidden></p>
 <dialog data-print-dialog class="ap-quick" aria-labelledby="ap-quick-heading"><div class="ap-quick-heading"><h2 id="ap-quick-heading">Chi tiết nhanh công việc</h2></div><div data-print-quick-body></div><footer><button type="button" data-print-close>Đóng</button><button type="button" class="ap-primary" data-print-full>Xem chi tiết đầy đủ</button></footer></dialog>`;

export function mountAdminPrint(doc = document, request = apiRequest, binaryFetch = fetch) {
  const panel = doc.querySelector('[data-admin-panel="print"]'), root = panel?.querySelector('#admin-print-content');
  if (!root || root.dataset.printMounted) return;
  root.dataset.printMounted = 'true'; root.classList.add('admin-print'); root.innerHTML = markup;
  const view = doc.defaultView, $ = selector => root.querySelector(selector);
  const filters = { q: '', page: 1, file_status: '', production_status: '', payment_status: '' };
  let rows = [], selected = null, opener, listRequest, detailRequest, generation = 0, detailGeneration = 0, total = 0;
  function notice(message) { $('[data-print-notice]').textContent = message; $('[data-print-notice]').hidden = !message; }
  function state(title, copy = '', action = '') {
    const box = $('[data-print-state]'); box.hidden = false;
    box.innerHTML = `<strong>${esc(title)}</strong><p>${esc(copy)}</p>${action}`;
    $('[data-print-results]').hidden = true; $('[data-print-pager]').hidden = true;
  }
  const actions = item => `<button type="button" data-print-quick="${identity(item)}" aria-label="Xem nhanh ${esc(item.design_code || 'dòng đơn')}">◉ <span>Xem nhanh</span></button>
    <button type="button" data-print-open="${identity(item)}">Chi tiết</button>`;
  function renderList() {
    const body = rows.map(item => `<tr><td><strong>${esc(item.order_code)}</strong><small>Dòng #${item.order_item_id}</small></td><td>${esc(item.design_code || 'Chưa có thiết kế')}</td>
      <td>${esc(item.product_name)}</td><td>${esc(item.component_label)}<small>${esc(item.physical_size || '—')}</small></td><td>${item.version_no ? `v${item.version_no}` : '—'}</td>
      <td><div class="ap-thumb">${picture(item)}</div></td><td>${badge(item.payment_label, item.payment_status)}</td><td>${badge(item.file_label, item.file_status)}</td><td>${badge(item.production_label, item.production_status)}</td><td>${date(item.updated_at)}</td><td>${actions(item)}</td></tr>`).join('');
    const cards = rows.map(item => `<article class="ap-card"><div class="ap-card-top"><div class="ap-thumb">${picture(item)}</div><div><strong>${esc(item.order_code)}</strong><small>${esc(item.design_code || 'Chưa có thiết kế')} · Dòng #${item.order_item_id}</small></div></div>
      <p>${esc(item.product_name)} · ${esc(item.component_label)} · ${esc(item.physical_size || '—')} · ${item.version_no ? `v${item.version_no}` : '—'}</p><div class="ap-badges">${statuses(item)}</div><footer>${actions(item)}</footer></article>`).join('');
    $('[data-print-results]').innerHTML = `<div class="ap-table-wrap"><table><caption>Danh sách công việc <small>${total} mục</small></caption><thead><tr>${['Mã đơn hàng', 'Mã thiết kế', 'Sản phẩm', 'Thành phần', 'Phiên bản', 'Preview', 'Thanh toán', 'File', 'Sản xuất', 'Cập nhật', 'Thao tác'].map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><div class="ap-cards">${cards}</div>`;
    $('[data-print-state]').hidden = true; $('[data-print-results]').hidden = false; $('[data-print-pager]').hidden = false;
    $('[data-print-count]').textContent = `Hiển thị ${(filters.page - 1) * 10 + 1}–${Math.min(filters.page * 10, total)} trong ${total} công việc`;
    $('[data-print-page-label]').textContent = `Trang ${filters.page} / ${Math.max(1, Math.ceil(total / 10))}`;
    $('[data-print-page="prev"]').disabled = filters.page <= 1; $('[data-print-page="next"]').disabled = filters.page * 10 >= total;
  }
  // Danh sách công việc lấy trang và bộ lọc từ panel hiện tại. Phản hồi cũ bị bỏ qua khi người dùng đổi mục hoặc tải thêm lượt khác.
  async function load() {
    if (panel.hidden) return;
    const current = ++generation; listRequest?.abort(); listRequest = new AbortController();
    notice(''); state('Đang tải công việc…'); root.setAttribute('aria-busy', 'true');
    const query = new URLSearchParams({ page: String(filters.page), page_size: '10' });
    for (const key of ['q', 'file_status', 'production_status', 'payment_status']) if (filters[key]) query.set(key, filters[key]);
    try {
      const response = await request(`admin/print-jobs?${query}`, { signal: listRequest.signal, cache: 'no-store' });
      if (current !== generation || panel.hidden) return;
      rows = response.data.items; total = response.data.total;
      root.querySelectorAll('[data-print-stat]').forEach(el => { el.textContent = String(response.data.summary[el.dataset.printStat] || 0); });
      if (!rows.length) {
        $('[data-print-results]').replaceChildren();
        const hasFilter = ['q', 'file_status', 'production_status', 'payment_status'].some(key => filters[key]);
        state(hasFilter ? 'Không tìm thấy kết quả' : 'Chưa có công việc sản xuất', hasFilter ? 'Thử thay đổi từ khóa hoặc bộ lọc.' : 'Chưa có dòng đơn hàng trong danh sách sản xuất.', hasFilter ? '<button type="button" data-print-reset>Xóa bộ lọc</button>' : '');
      } else renderList();
    } catch (error) {
      if (current !== generation || error.name === 'AbortError' || panel.hidden) return;
      state([401, 403].includes(error.status) ? 'Quyền truy cập không hợp lệ' : 'Không thể tải dữ liệu',
        [401, 403].includes(error.status) ? 'Vui lòng đăng nhập bằng tài khoản Admin.' : 'Vui lòng thử lại.', '<button type="button" data-print-retry>Thử lại</button>');
    } finally { if (current === generation) root.removeAttribute('aria-busy'); }
  }
  function closeQuick() {
    const dialog = $('[data-print-dialog]');
    if (dialog.open) { if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
    opener?.focus();
  }
  async function openDetail(item, quick = false) {
    if (!item) return;
    const current = ++detailGeneration; detailRequest?.abort(); detailRequest = new AbortController();
    selected = null; opener = doc.activeElement; notice('');
    const target = quick ? $('[data-print-quick-body]') : $('[data-print-detail]');
    target.innerHTML = '<p role="status">Đang tải chi tiết…</p>';
    if (quick) {
      $('[data-print-full]').disabled = true;
      const dialog = $('[data-print-dialog]');
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
      $('[data-print-close]').focus();
    } else { $('[data-print-list]').hidden = true; target.hidden = false; }
    try {
      const response = await request(detailPath(item), { signal: detailRequest.signal, cache: 'no-store' });
      if (current !== detailGeneration || panel.hidden) return;
      // Danh sách print-files xác nhận đúng item/component trước khi mở nút tải, kể cả khi workspace báo ready.
      const resolved = await resolvePrintFile(response.data, request, { signal: detailRequest.signal, cache: 'no-store' });
      if (current !== detailGeneration || panel.hidden) return;
      selected = resolved;
      if (quick) {
        target.innerHTML = `<div class="ap-quick-grid"><div class="ap-preview">${picture(selected)}</div><div><h3>${esc(selected.order_code)}</h3><p>Dòng đơn #${selected.order_item_id} · ${esc(selected.design_code || '—')}</p><p>${esc(selected.product_name)}</p><p>${esc(selected.component_label)} · ${esc(selected.physical_size || '—')} · v${selected.version_no ?? '—'}</p>${statusFields(selected)}</div></div>`;
        $('[data-print-full]').disabled = false;
      } else renderDetail();
    } catch (error) {
      if (current !== detailGeneration || error.name === 'AbortError') return;
      target.innerHTML = `${quick ? '' : '<button type="button" data-print-back>← Danh sách</button>'}<p role="alert">${esc(error.status === 403 ? 'Quyền truy cập không hợp lệ.' : 'Không tải được chi tiết công việc. Vui lòng thử lại.')}</p>`;
    }
  }
  function renderDetail() {
    const item = selected;
    $('[data-print-detail]').innerHTML = `<button type="button" data-print-back>← Danh sách công việc</button><div class="ap-detail-title"><div><h2>${esc(item.order_code)} · ${esc(item.design_code || 'Chưa có thiết kế')}</h2><p>Dòng đơn #${item.order_item_id}${item.component_no ? ` · Thành phần ${item.component_no}` : ''}</p></div>${statusFields(item)}</div>
      <div class="ap-detail-grid"><div class="ap-preview">${picture(item)}</div><div class="ap-file-card"><h3>${esc(item.product_name)}</h3><p>${esc(item.component_label)} · ${esc(item.physical_size || '—')} · Phiên bản ${item.version_no ?? '—'}</p>
      ${item.product_id === 7 ? `<p>${item.qr_linked ? 'QR: Đã liên kết' : 'QR: Chưa liên kết'}</p>` : ''}
      <h3>${item.file_status === 'ready' ? 'File sản xuất đã sẵn sàng' : esc(item.file_label)}</h3>
      <dl class="ap-file-meta"><div><dt>Loại file in</dt><dd>${item.file_status === 'ready' ? 'PNG' : 'Chưa xác nhận (yêu cầu PNG)'}</dd></div><div><dt>Kích thước file</dt><dd>${fileSize(item.print_size_bytes)}</dd></div></dl>
      ${downloadButton(item)}<p class="ap-muted">Cập nhật: ${date(item.updated_at)}</p></div></div>
      <section class="ap-history"><h3>Lịch sử đơn hàng</h3>${item.history?.length ? `<ol>${item.history.map(event => `<li><time>${date(event.created_at)}</time> · ${esc(event.reason || event.to_status)}</li>`).join('')}</ol>` : '<p>Chưa có cập nhật lịch sử.</p>'}<p>Trạng thái hiện tại: ${esc(item.production_label)}.</p></section>`;
    $('[data-print-detail] h2')?.setAttribute('tabindex', '-1'); $('[data-print-detail] h2')?.focus();
  }
  async function download(button) {
    if (!selected?.download_enabled || !selected.download_url) return;
    const item = selected; button.disabled = true; button.setAttribute('aria-busy', 'true'); notice('Đang tải file sản xuất…');
    try {
      const response = await binaryFetch(item.download_url, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) {
        const payload = await response.json().catch(() => null), message = payload?.error?.message || 'Không thể tải file sản xuất.';
        if ([401, 403, 404, 409, 422, 503].includes(response.status) && selected === item) {
          selected = { ...item, download_enabled: false, download_url: null, download_reason: message };
          renderDetail();
        }
        throw Error(message);
      }
      // Chỉ báo tải thành công sau khi nhận phản hồi PNG; không lưu JSON lỗi dưới tên file ảnh.
      if (!response.headers.get('content-type')?.startsWith('image/png')) throw Error('File trả về không phải PNG.');
      const url = view.URL.createObjectURL(await response.blob()), link = doc.createElement('a');
      link.href = url; link.download = `Memoria-${item.order_code}-dong-${item.order_item_id}${item.component_no ? `-tp${item.component_no}` : ''}-v${item.version_no}.png`;
      link.click(); view.setTimeout(() => view.URL.revokeObjectURL(url), 1000); notice('Đã tải file sản xuất.');
    } catch (error) { notice(error.message || 'Không thể tải file sản xuất. Vui lòng thử lại.'); }
    finally {
      button.removeAttribute('aria-busy');
      if (button.isConnected) button.disabled = !selected?.download_enabled;
    }
  }
  function reset() { Object.assign(filters, { q: '', page: 1, file_status: '', production_status: '', payment_status: '' }); $('[data-print-search]').value = ''; $('[data-print-filters]').reset(); syncTabs(''); load(); }
  function syncTabs(value) { root.querySelectorAll('[data-print-tab]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.printTab === value))); }
  $('[data-print-search-form]').addEventListener('submit', event => { event.preventDefault(); filters.q = $('[data-print-search]').value.trim(); filters.page = 1; load(); });
  $('[data-print-filters]').addEventListener('submit', event => { event.preventDefault(); const form = event.currentTarget;
    for (const key of ['file_status', 'production_status', 'payment_status']) filters[key] = form.elements[key].value;
    filters.page = 1; syncTabs(''); form.hidden = true; $('[data-print-filter-toggle]').setAttribute('aria-expanded', 'false'); load(); });
  $('[data-print-dialog]').addEventListener('cancel', () => { detailRequest?.abort(); detailGeneration++; });
  root.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    const keys = button.dataset;
    if ('printTab' in keys) { filters.file_status = keys.printTab === 'error' ? 'error' : ''; filters.production_status = keys.printTab === 'error' ? '' : keys.printTab; filters.page = 1; syncTabs(keys.printTab); load(); }
    if ('printFilterToggle' in keys) { const form = $('[data-print-filters]'); form.hidden = !form.hidden; button.setAttribute('aria-expanded', String(!form.hidden)); }
    if ('printReset' in keys) reset();
    if ('printRetry' in keys) load();
    if ('printPage' in keys) { filters.page += keys.printPage === 'next' ? 1 : -1; load(); }
    if ('printQuick' in keys || 'printOpen' in keys) openDetail(rows.find(item => identity(item) === (keys.printQuick || keys.printOpen)), 'printQuick' in keys);
    if ('printClose' in keys) { detailRequest?.abort(); detailGeneration++; closeQuick(); }
    if ('printFull' in keys && selected) { const item = selected; closeQuick(); openDetail(item); }
    if ('printBack' in keys) { detailRequest?.abort(); detailGeneration++; $('[data-print-detail]').hidden = true; $('[data-print-list]').hidden = false; load(); $('[data-print-search]').focus(); }
    if ('printDownload' in keys) download(button);
  });
  panel.addEventListener('admin:pagechange', () => {
    if (panel.hidden) { generation++; detailGeneration++; listRequest?.abort(); detailRequest?.abort(); closeQuick(); root.removeAttribute('aria-busy'); }
    else if ($('[data-print-detail]').hidden) load();
  });
  if (!panel.hidden) load();
}

if (typeof document !== 'undefined') mountAdminPrint(document);
