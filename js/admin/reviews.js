import { apiRequest } from '../core/api-client.js';

// Mã hóa ký tự đặc biệt trước khi ghép dữ liệu người dùng vào giao diện quản trị.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusLabel = value => value === 'visible' ? 'Hiển thị' : 'Đã ẩn';
const statusBadge = review => `<span class="ar-badge" data-status="${review.status === 'visible' ? 'visible' : 'hidden'}">${statusLabel(review.status)}</span>`;
const stars = rating => { const score = Math.max(0, Math.min(5, Number(rating) || 0)); return `<span class="ar-stars" data-review-rating role="img" aria-label="${score} trên 5 sao"><span aria-hidden="true">${'★'.repeat(score)}<span>${'★'.repeat(5 - score)}</span></span></span>`; };
const dateLabel = value => { const date = new Date(value); return !value || Number.isNaN(date.getTime()) ? 'Chưa có ngày' : new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(date); };
const errorText = (error, fallback) => error.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : error.status === 403 ? 'Bạn không có quyền quản lý đánh giá.' : fallback;
const icon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const icons = {
 total:icon('<path d="M4 4h16v12H8l-4 4V4Z"/><path d="M8 8h8M8 12h5"/>'),
 rating:icon('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>'),
 replied:icon('<path d="M20 11v8H4V5h10M9 10l3 3 8-9"/>'),
 unreplied:icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
 product:icon('<path d="m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5"/>'),
 image:icon('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>')
};
const replyState = review => !Object.hasOwn(review,'admin_reply') || (review.admin_reply !== null && typeof review.admin_reply !== 'string') ? null : Boolean(review.admin_reply?.trim());
const replyBadge = review => { const replied=replyState(review);return `<span class="ar-reply-badge" data-replied="${replied === null ? 'unknown' : replied}">${replied === null ? 'Chưa có dữ liệu phản hồi' : replied ? 'Đã phản hồi' : 'Chưa phản hồi'}</span>`; };
const initial = review => esc(Array.from((review.display_name || 'K').trim())[0]?.toLocaleUpperCase('vi-VN') || 'K');
const layout = `<section class="ar-stats" aria-label="Thống kê đánh giá">
 ${[['total','Tổng đánh giá','Tất cả trạng thái'],['rating','Điểm trung bình','Đánh giá đang hiển thị'],['replied','Đã phản hồi','Có phản hồi của cửa hàng'],['unreplied','Chưa phản hồi','Đang chờ cửa hàng']].map(([key,label,hint]) => `<article class="ar-stat"><span class="ar-stat-icon">${icons[key]}</span><span class="ar-stat-label">${label}</span><strong data-review-stat="${key}">—</strong><small>${hint}</small></article>`).join('')}
 </section><p class="ar-stats-note" data-review-stats-note role="status">Đang chờ dữ liệu thống kê.</p>
 <div class="ar-filters" aria-label="Bộ lọc đánh giá">
 <label><span class="ar-sr-only">Sản phẩm</span><select data-review-product><option value="">Tất cả sản phẩm</option></select></label>
 <label><span class="ar-sr-only">Trạng thái</span><select data-review-status><option value="">Tất cả trạng thái</option><option value="visible">Hiển thị</option><option value="hidden">Đã ẩn</option></select></label>
 <button type="button" class="ar-reset" data-review-reset>Đặt lại</button></div>
 <div class="ar-workspace"><section class="ar-list" aria-label="Danh sách đánh giá"><header class="ar-list-heading"><h2>Danh sách đánh giá</h2><span data-review-list-total>—</span></header><div data-review-list aria-live="polite"></div>
 <nav class="ar-pagination" aria-label="Phân trang đánh giá" data-review-pagination hidden><button type="button" data-review-prev aria-label="Trang trước">‹</button><div data-review-pages></div><button type="button" data-review-next aria-label="Trang sau">›</button><span data-review-count></span></nav></section>
 <section class="ar-detail" data-review-detail aria-label="Chi tiết đánh giá"></section></div>`;

// Dùng lại cấu trúc phản hồi, bộ lọc, đường dẫn ảnh và quy tắc cập nhật của PR #67.
export function manageAdminReviews({ root, request = apiRequest }) {
  if (!root) throw new Error('ADMIN_REVIEWS_ROOT_REQUIRED');
  const doc = root.ownerDocument, view = doc.defaultView, $ = selector => root.querySelector(selector);
  root.classList.add('admin-reviews'); root.innerHTML = layout;
  let page = 1, total = 0, limit = 6, rows = [], selectedId = null, generation = 0, controller, busy = false, disposed = false;
  let replyUnavailable = false;
  const replySupported = review => Boolean(review && Object.hasOwn(review,'admin_reply') && !replyUnavailable);
  let productsLoaded = false, productPromise, indexSnapshot = null;
  let summaryRows = null, summaryComplete = false;
  const products = new Map(), drafts = new Map();
  const current = () => rows.find(row => row.review_id === selectedId);
  function rememberProducts(reviews) { for (const row of reviews) if (Number.isSafeInteger(row.product_id) && row.product_id > 0) products.set(row.product_id, row.product_name || `Sản phẩm #${row.product_id}`); }
  // Tạo danh sách lựa chọn từ các mã sản phẩm đã ghi nhận.
  function productOptions() {
    const selected = $('[data-review-product]').value;
    $('[data-review-product]').innerHTML = '<option value="">Tất cả sản phẩm</option>' + [...products].sort((a,b) => a[1].localeCompare(b[1], 'vi')).map(([id,name]) => `<option value="${id}">${esc(name)}</option>`).join('');
    $('[data-review-product]').value = selected;
  }
  // Tách dữ liệu nghiệp vụ khỏi phần bao ngoài của phản hồi API.
  function responseData(response) {
    const data = response?.data;
    if (!response?.success || !Array.isArray(data?.reviews) || !Number.isSafeInteger(data.total) || data.total < 0 || data.reviews.some(row => !Number.isSafeInteger(row.review_id) || row.review_id < 1 || !['visible','hidden'].includes(row.status))) throw Error('INVALID_REVIEW_RESPONSE');
    return data;
  }
  function statistics(message) {
    const all = summaryRows ? [...summaryRows.values()] : [];
    const visible = all.filter(row => row.status === 'visible');
    const ratingsKnown = visible.every(row => Number.isInteger(row.rating) && row.rating >= 1 && row.rating <= 5);
    const repliesKnown = all.every(row => replyState(row) !== null);
    const replied = all.filter(row => replyState(row) === true).length;
    const values = {total:summaryComplete ? all.length : '—',rating:summaryComplete && ratingsKnown && visible.length ? new Intl.NumberFormat('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1}).format(visible.reduce((sum,row)=>sum+row.rating,0)/visible.length) : '—',replied:summaryComplete && repliesKnown ? replied : '—',unreplied:summaryComplete && repliesKnown ? all.length-replied : '—'};
    for(const [name,value] of Object.entries(values)) $(`[data-review-stat="${name}"]`).textContent = String(value);
    $('[data-review-stats-note]').textContent = message || (!summaryComplete ? 'Thống kê chưa khả dụng: chưa đọc đủ dữ liệu đánh giá.' : !repliesKnown || !ratingsKnown ? 'Một số thống kê chưa khả dụng do API thiếu dữ liệu điểm hoặc phản hồi.' : !visible.length ? 'Thống kê toàn bộ đánh giá. Chưa có điểm trung bình của đánh giá hiển thị.' : 'Thống kê toàn bộ đánh giá, không thay đổi theo bộ lọc.');
  }
  // Tái sử dụng lượt quét bộ lọc sản phẩm để thống kê đủ đánh giá, kể cả sản phẩm đã ẩn.
  // Không suy ra tổng toàn bộ từ trang danh sách đang hiển thị.
  // Lập chỉ mục ID và tên từ cùng API quản trị, kể cả sản phẩm đã ẩn nhưng còn đánh giá.
  // Nhờ đó bộ lọc dùng đúng dữ liệu quản trị hiện có.
  async function loadProducts() {
    if (productsLoaded) return indexSnapshot;
    if (!productPromise) productPromise = (async () => {
      let indexPage = 1, count = 0, expected = 1, firstTotal = null, consistent = true;
      const collected = new Map();
      while (count < expected) {
        const data = responseData(await request(`admin/reviews?page=${indexPage}&limit=50`, { cache:'no-store' }));
        if (disposed) return;
        if (firstTotal === null) firstTotal = data.total;
        if (firstTotal !== data.total) consistent = false;
        rememberProducts(data.reviews); expected = data.total; count += data.reviews.length;
        const before = collected.size;
        for(const row of data.reviews) collected.set(row.review_id,{...row});
        if (!data.reviews.length || collected.size === before) break;
        indexPage++;
      }
      if (!disposed) { productsLoaded = true; indexSnapshot = {rows:collected,complete:consistent && collected.size === expected && count === collected.size}; return indexSnapshot; }
    })().finally(() => { productPromise = null; });
    return productPromise;
  }
  // Đồng bộ bộ lọc và nút thao tác với trạng thái tải hiện tại.
  function controls() {
    root.querySelectorAll('.ar-filters select,.ar-filters button,.ar-pagination button,[data-review-select],[data-review-save],[data-review-toggle],textarea').forEach(node => { node.disabled = busy; });
    root.querySelectorAll('textarea,[data-review-save]').forEach(node => { node.disabled = busy || !replySupported(current()); });
    if (!busy) { $('[data-review-prev]').disabled = page <= 1; $('[data-review-next]').disabled = page * limit >= total; }
    $('[data-review-detail]').setAttribute('aria-busy', String(busy));
  }
  // Dựng danh sách đánh giá và các nút chuyển trang theo kết quả truy vấn.
  function renderList() {
    $('[data-review-list-total]').textContent = `${total} đánh giá`;
    $('[data-review-list]').innerHTML = rows.map(review => `<button type="button" class="ar-row" data-review-select="${review.review_id}" aria-pressed="${selectedId === review.review_id}">
      <span class="ar-avatar" aria-hidden="true">${initial(review)}</span><span class="ar-row-body"><span class="ar-row-title"><strong>${esc(review.display_name || 'Khách hàng')}</strong><time>${dateLabel(review.created_at)}</time></span>
      <span class="ar-row-rating">${stars(review.rating)}${replyBadge(review)}</span><span class="ar-excerpt"><strong>${esc(review.product_name)}</strong><span>${esc(review.comment || 'Không có nhận xét.')}</span></span>
      <span class="ar-row-status">${statusBadge(review)}</span></span><span class="ar-chevron" aria-hidden="true">›</span></button>`).join('');
    const pages = Math.max(1, Math.ceil(total / limit));
    $('[data-review-pages]').innerHTML = Array.from({length:Math.min(5,pages)}, (_,i) => Math.min(Math.max(1,page-2),Math.max(1,pages-4))+i).map(n => `<button type="button" data-review-page="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join('');
    $('[data-review-count]').textContent = `Trang ${page}/${pages} · ${total} đánh giá`;
    $('[data-review-pagination]').hidden = !total; controls();
  }
  // Hiển thị nội dung đầy đủ, ảnh đính kèm và phần trả lời của cửa hàng.
  function detail(message = '') {
    const review = current(), box = $('[data-review-detail]');
    if (!review) { box.innerHTML = '<p class="ar-placeholder">Chọn một đánh giá để xem chi tiết.</p>'; return; }
    const ids = Array.isArray(review.image_ids) ? review.image_ids.filter(id => Number.isSafeInteger(id) && id > 0).slice(0,3) : [];
    box.innerHTML = `<button type="button" class="ar-back" data-review-back>← Danh sách đánh giá</button><h2 tabindex="-1" data-review-detail-heading>Chi tiết đánh giá</h2>
      <div class="ar-detail-person"><span class="ar-avatar" aria-hidden="true">${initial(review)}</span><div><h3>${esc(review.display_name || 'Khách hàng')}</h3><time>${dateLabel(review.created_at)}</time></div><div class="ar-detail-score">${stars(review.rating)}${statusBadge(review)}</div></div>
      <p class="ar-product">${icons.product}<span>Sản phẩm: <strong>${esc(review.product_name)}</strong></span></p><p class="ar-comment">${esc(review.comment || 'Không có nhận xét.')}</p>
      ${ids.length ? `<div class="ar-images" data-review-images>${ids.map(id => `<a href="/api/admin/reviews/images/${id}" target="_blank" rel="noopener" aria-label="Mở ảnh đánh giá trong tab mới"><img src="/api/admin/reviews/images/${id}" alt="Ảnh khách gửi kèm đánh giá" loading="lazy"></a>`).join('')}</div>` : '<p class="ar-no-images">Không có ảnh đính kèm.</p>'}
      <form class="ar-reply" data-review-reply><label for="ar-reply-input">Phản hồi của cửa hàng</label><textarea id="ar-reply-input" name="reply" rows="4" maxlength="1000" aria-describedby="ar-reply-hint ar-review-feedback" placeholder="Nhập phản hồi…">${esc(drafts.get(review.review_id) ?? review.admin_reply ?? '')}</textarea>
      <div class="ar-reply-meta"><p id="ar-reply-hint" class="ar-hint">${replySupported(review) ? 'Tối đa 1.000 ký tự.' : 'Phản hồi hiện chưa khả dụng. Bạn vẫn có thể ẩn hoặc hiện đánh giá.'}</p><span data-review-reply-count>${(drafts.get(review.review_id) ?? review.admin_reply ?? '').length}/1.000 ký tự</span></div><p id="ar-review-feedback" class="ar-feedback" role="status" aria-live="polite">${esc(message)}</p>
      <div class="ar-actions"><button type="button" class="ar-toggle" data-review-toggle>${review.status === 'visible' ? 'Ẩn đánh giá' : 'Hiện đánh giá'}</button><button type="submit" class="ar-primary" data-review-save>Lưu phản hồi</button></div></form>`;
    box.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { const failed = doc.createElement('p'); failed.className = 'ar-image-error'; failed.innerHTML = `${icons.image}<span>Không tải được ảnh đánh giá. Ảnh hiện chưa khả dụng.</span>`; img.closest('a').replaceWith(failed); }, {once:true}));
    controls();
  }
  function state(message, retry = false) {
    rows = []; selectedId = null; root.classList.remove('ar-detail-open');
    $('[data-review-list-total]').textContent = '—';
    $('[data-review-list]').innerHTML = `<div class="ar-state" role="status"><p>${esc(message)}</p>${retry ? '<button type="button" data-review-retry>Thử lại</button>' : ''}</div>`;
    $('[data-review-pagination]').hidden = true; detail();
  }
  // Bỏ qua phản hồi đến muộn sau khi người dùng đổi trang hoặc bộ lọc.
  // Mỗi lượt tải mang mã riêng. Bỏ phản hồi lỗi thời khi người quản trị đổi bộ lọc hoặc rời panel để dữ liệu không ghi đè.
  async function load() {
    if (busy || disposed) return;
    const version = ++generation; controller?.abort(); controller = new AbortController();
    const query = new URLSearchParams({page:String(page),limit:String(limit)});
    for (const [key,selector] of [['product_id','[data-review-product]'],['status','[data-review-status]']]) { const value = $(selector).value; if (value) query.set(key,value); }
    const previousId = selectedId; state('Đang tải đánh giá…'); root.setAttribute('aria-busy','true');
    summaryRows = null; summaryComplete = false; statistics('Đang tải thống kê đánh giá…');
    try {
      const data = responseData(await request(`admin/reviews?${query}`, {cache:'no-store',signal:controller.signal}));
      if (disposed || version !== generation) return;
      let snapshot;
      if (!query.has('product_id') && !query.has('status') && !data.total) {
        snapshot = indexSnapshot = {rows:new Map(),complete:true};
        productsLoaded = true; products.clear();
      }
      else {
        if (page === 1 && !query.has('product_id') && !query.has('status')) productsLoaded = false;
        try { snapshot = await loadProducts(); }
        catch(error) { if ([401,403].includes(error.status)) throw error; snapshot = {rows:new Map(),complete:false}; }
      }
      if (disposed || version !== generation) return;
      summaryRows = snapshot.rows; summaryComplete = snapshot.complete; statistics();
      total = data.total;
      if (page > 1 && page > Math.max(1,Math.ceil(total/limit))) { page = Math.max(1,Math.ceil(total/limit)); return load(); }
      rows = data.reviews; rememberProducts(rows); productOptions();
      if (!rows.length) { state(query.has('product_id') || query.has('status') ? 'Không tìm thấy đánh giá phù hợp. Thử đặt lại bộ lọc.' : 'Chưa có đánh giá.'); $('[data-review-list-total]').textContent = `${total} đánh giá`; }
      else { selectedId = rows.some(row => row.review_id === previousId) ? previousId : rows[0].review_id; renderList(); detail(); }
    } catch (error) {
      if (!disposed && version === generation && error.name !== 'AbortError') { summaryRows=null;summaryComplete=false;statistics('Thống kê chưa khả dụng vì không tải được dữ liệu.');state(errorText(error,'Không tải được đánh giá. Vui lòng thử lại.'),true); }
    } finally { if (version === generation) root.removeAttribute('aria-busy'); }
  }
  // Tách thao tác lưu phản hồi khỏi thao tác ẩn hoặc hiện đánh giá.
  // Khóa thao tác đang ghi và chỉ đổi trạng thái hoặc nội dung phản hồi khi máy chủ trả về đúng bản ghi.
  async function mutate(kind) {
    const review = current(); if (!review || busy) return;
    if (kind === 'reply' && !replySupported(review)) return;
    const reply = $('textarea').value.trim(); drafts.set(review.review_id,$('textarea').value);
    const feedback = $('.ar-feedback');
    if (kind === 'reply' && (!reply || reply.length > 1000)) { feedback.textContent = 'Phản hồi phải có từ 1 đến 1.000 ký tự.'; $('textarea').setAttribute('aria-invalid','true'); $('textarea').focus(); return; }
    $('textarea').removeAttribute('aria-invalid'); busy = true; controls();
    feedback.textContent = kind === 'reply' ? 'Đang lưu phản hồi…' : 'Đang cập nhật trạng thái…';
    try {
      const status = review.status === 'visible' ? 'hidden' : 'visible';
      const result = await request(`admin/reviews/${review.review_id}/${kind}`, {method:kind === 'reply' ? 'PUT' : 'PATCH',body:JSON.stringify(kind === 'reply' ? {reply} : {status})});
      if (!result?.success) throw Error('REVIEW_MUTATION_FAILED');
      if (disposed) return;
      if (kind === 'reply') { review.admin_reply = reply; drafts.delete(review.review_id); renderList(); detail('Đã lưu phản hồi.'); }
      else { review.status = status; renderList(); detail('Đã cập nhật trạng thái đánh giá.'); }
      if(summaryRows?.has(review.review_id)) { Object.assign(summaryRows.get(review.review_id),review); statistics(); }
      busy = false;
      if (kind === 'status' && $('[data-review-status]').value && $('[data-review-status]').value !== status) await load();
    } catch (error) {
      if (!disposed && kind === 'reply' && [404,405,501].includes(error.status)) {
        replyUnavailable = true; detail('Phản hồi hiện chưa khả dụng. Nội dung đã nhập được giữ lại.');
      } else if (!disposed) feedback.textContent = errorText(error,kind === 'reply' ? 'Không lưu được phản hồi. Nội dung đã nhập được giữ lại. Vui lòng thử lại.' : 'Không cập nhật được trạng thái. Vui lòng thử lại.');
    } finally { busy = false; if (!disposed) controls(); }
  }
  // Xử lý các nút từ vùng cha để danh sách vẫn hoạt động sau khi dựng lại.
  function click(event) {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    const keys = button.dataset;
    if ('reviewSelect' in keys) { selectedId = Number(keys.reviewSelect); root.classList.add('ar-detail-open'); renderList(); detail(); $('[data-review-detail-heading]').focus(); }
    if ('reviewBack' in keys) { root.classList.remove('ar-detail-open'); $(`[data-review-select="${selectedId}"]`)?.focus(); }
    if ('reviewToggle' in keys) mutate('status');
    if ('reviewRetry' in keys) load();
    if ('reviewReset' in keys) { $('[data-review-product]').value = ''; $('[data-review-status]').value = ''; page = 1; load(); }
    if ('reviewPrev' in keys || 'reviewNext' in keys || 'reviewPage' in keys) { page = 'reviewPage' in keys ? Number(keys.reviewPage) : page + ('reviewNext' in keys ? 1 : -1); load(); }
  }
  function change(event) { if (event.target.matches('[data-review-product],[data-review-status]')) { page = 1; load(); } }
  function input(event) { if (event.target.matches('textarea') && current()) { drafts.set(selectedId,event.target.value); $('[data-review-reply-count]').textContent = `${event.target.value.length}/1.000 ký tự`; } }
  function submit(event) { if (event.target.matches('[data-review-reply]')) { event.preventDefault(); mutate('reply'); } }
  root.addEventListener('click',click); root.addEventListener('change',change); root.addEventListener('input',input); root.addEventListener('submit',submit);
  return { load, dispose() { disposed = true; generation++; controller?.abort(); root.removeEventListener('click',click); root.removeEventListener('change',change); root.removeEventListener('input',input); root.removeEventListener('submit',submit); root.replaceChildren(); } };
}

// Chỉ tải dữ liệu khi mục đánh giá được mở trong khung quản trị.
export function mountAdminReviews(doc = document, request = apiRequest) {
  const panel = doc.querySelector('[data-admin-panel="reviews"]'), root = panel?.querySelector('#admin-reviews-content');
  if (!root || panel.dataset.reviewsBound) return;
  panel.dataset.reviewsBound = 'true';
  const reviews = manageAdminReviews({root,request});
  const open = () => { if (!panel.hidden) reviews.load(); };
  panel.addEventListener('admin:pagechange',open); open();
  return reviews;
}
if (typeof document !== 'undefined') mountAdminReviews(document);
