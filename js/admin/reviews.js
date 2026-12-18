import { apiRequest } from '../core/api-client.js';

// Mã hóa ký tự đặc biệt trước khi ghép dữ liệu người dùng vào giao diện quản trị.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusLabel = value => value === 'visible' ? 'Hiển thị' : 'Đã ẩn';
const statusBadge = review => `<span class="ar-badge" data-status="${review.status === 'visible' ? 'visible' : 'hidden'}">${statusLabel(review.status)}</span>`;
const stars = rating => { const score = Math.max(0, Math.min(5, Number(rating) || 0)); return `<span class="ar-stars" data-review-rating role="img" aria-label="${score} trên 5 sao"><span aria-hidden="true">${'★'.repeat(score)}<span>${'★'.repeat(5 - score)}</span></span></span>`; };
const dateLabel = value => { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Chưa có ngày' : new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(date); };
const errorText = (error, fallback) => error.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : error.status === 403 ? 'Bạn không có quyền quản lý đánh giá.' : fallback;
const layout = `<div class="ar-filters" aria-label="Bộ lọc đánh giá">
 <label><span class="ar-sr-only">Sản phẩm</span><select data-review-product><option value="">Tất cả sản phẩm</option></select></label>
 <label><span class="ar-sr-only">Trạng thái</span><select data-review-status><option value="">Tất cả trạng thái</option><option value="visible">Hiển thị</option><option value="hidden">Đã ẩn</option></select></label>
 <button type="button" class="ar-reset" data-review-reset>Đặt lại</button></div>
 <div class="ar-workspace"><section class="ar-list" aria-label="Danh sách đánh giá"><div data-review-list aria-live="polite"></div>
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
  let productsLoaded = false, productPromise;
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
  // Lập chỉ mục ID và tên từ cùng API quản trị, kể cả sản phẩm đã ẩn nhưng còn đánh giá.
  // Nhờ đó bộ lọc dùng đúng dữ liệu quản trị hiện có.
  async function loadProducts() {
    if (productsLoaded) return;
    if (!productPromise) productPromise = (async () => {
      let indexPage = 1, count = 0, expected = 1;
      while (count < expected) {
        const data = responseData(await request(`admin/reviews?page=${indexPage}&limit=50`, { cache:'no-store' }));
        if (disposed) return;
        rememberProducts(data.reviews); expected = data.total; count += data.reviews.length;
        if (!data.reviews.length) break;
        indexPage++;
      }
      if (!disposed) { productsLoaded = true; productOptions(); }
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
    $('[data-review-list]').innerHTML = rows.map(review => `<button type="button" class="ar-row" data-review-select="${review.review_id}" aria-pressed="${selectedId === review.review_id}">
      <span class="ar-reviewer"><strong>${esc(review.display_name || 'Khách hàng')}</strong>${stars(review.rating)}</span>
      <span class="ar-excerpt"><strong>${esc(review.product_name)}</strong><span>${esc(review.comment || 'Không có nhận xét.')}</span></span>
      ${statusBadge(review)}<span class="ar-chevron" aria-hidden="true">›</span></button>`).join('');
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
      <div class="ar-detail-person"><span class="ar-avatar" aria-hidden="true">${esc((review.display_name || 'K').trim().charAt(0).toUpperCase())}</span><div><h3>${esc(review.display_name || 'Khách hàng')}</h3><time>${dateLabel(review.created_at)}</time></div><div class="ar-detail-score">${stars(review.rating)}${statusBadge(review)}</div></div>
      <p class="ar-product">Sản phẩm: <strong>${esc(review.product_name)}</strong></p><p class="ar-comment">${esc(review.comment || 'Không có nhận xét.')}</p>
      ${ids.length ? `<div class="ar-images" data-review-images>${ids.map(id => `<img src="/api/admin/reviews/images/${id}" alt="Ảnh khách gửi kèm đánh giá" loading="lazy">`).join('')}</div>` : ''}
      <form class="ar-reply" data-review-reply><label for="ar-reply-input">Phản hồi của cửa hàng</label><textarea id="ar-reply-input" name="reply" rows="4" maxlength="1000" aria-describedby="ar-reply-hint ar-review-feedback" placeholder="Nhập phản hồi…">${esc(drafts.get(review.review_id) ?? review.admin_reply ?? '')}</textarea>
      <p id="ar-reply-hint" class="ar-hint">${replySupported(review) ? 'Tối đa 1.000 ký tự.' : 'Phản hồi hiện chưa khả dụng. Bạn vẫn có thể ẩn hoặc hiện đánh giá.'}</p><p id="ar-review-feedback" class="ar-feedback" role="status" aria-live="polite">${esc(message)}</p>
      <div class="ar-actions"><button type="button" class="ar-toggle" data-review-toggle>${review.status === 'visible' ? 'Ẩn đánh giá' : 'Hiện đánh giá'}</button><button type="submit" class="ar-primary" data-review-save>Lưu phản hồi</button></div></form>`;
    box.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { const failed = doc.createElement('p'); failed.className = 'ar-image-error'; failed.textContent = 'Không tải được ảnh đánh giá. Ảnh hiện chưa khả dụng; các thao tác khác vẫn sử dụng được.'; img.replaceWith(failed); }, {once:true}));
    controls();
  }
  function state(message, retry = false) {
    rows = []; selectedId = null; root.classList.remove('ar-detail-open');
    $('[data-review-list]').innerHTML = `<div class="ar-state" role="status"><p>${esc(message)}</p>${retry ? '<button type="button" data-review-retry>Thử lại</button>' : ''}</div>`;
    $('[data-review-pagination]').hidden = true; detail();
  }
  // Bỏ qua phản hồi đến muộn sau khi người dùng đổi trang hoặc bộ lọc.
  async function load() {
    if (busy || disposed) return;
    const version = ++generation; controller?.abort(); controller = new AbortController();
    const query = new URLSearchParams({page:String(page),limit:String(limit)});
    for (const [key,selector] of [['product_id','[data-review-product]'],['status','[data-review-status]']]) { const value = $(selector).value; if (value) query.set(key,value); }
    const previousId = selectedId; state('Đang tải đánh giá…'); root.setAttribute('aria-busy','true');
    try {
      const data = responseData(await request(`admin/reviews?${query}`, {cache:'no-store',signal:controller.signal}));
      if (disposed || version !== generation) return;
      if (data.total || query.has('product_id') || query.has('status')) await loadProducts();
      if (disposed || version !== generation) return;
      total = data.total;
      if (page > 1 && page > Math.max(1,Math.ceil(total/limit))) { page = Math.max(1,Math.ceil(total/limit)); return load(); }
      rows = data.reviews; rememberProducts(rows); productOptions();
      if (!rows.length) state(query.has('product_id') || query.has('status') ? 'Không tìm thấy đánh giá phù hợp. Thử đặt lại bộ lọc.' : 'Chưa có đánh giá.');
      else { selectedId = rows.some(row => row.review_id === previousId) ? previousId : rows[0].review_id; renderList(); detail(); }
    } catch (error) {
      if (!disposed && version === generation && error.name !== 'AbortError') state(errorText(error,'Không tải được đánh giá. Vui lòng thử lại.'),true);
    } finally { if (version === generation) root.removeAttribute('aria-busy'); }
  }
  // Tách thao tác lưu phản hồi khỏi thao tác ẩn hoặc hiện đánh giá.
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
      if (kind === 'reply') { review.admin_reply = reply; drafts.delete(review.review_id); detail('Đã lưu phản hồi.'); }
      else { review.status = status; renderList(); detail('Đã cập nhật trạng thái đánh giá.'); }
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
  function input(event) { if (event.target.matches('textarea') && current()) drafts.set(selectedId,event.target.value); }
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
