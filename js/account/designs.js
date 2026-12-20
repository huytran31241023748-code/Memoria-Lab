import { apiRequest } from '../core/api-client.js';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const formatDate = value => value ? dateFormat.format(new Date(value)) : '';

// Khởi tạo trạng thái danh sách và bộ lọc trong mục thiết kế cá nhân.
export function mountAccountDesigns(document) {
  const panel = document.getElementById('designs');
  if (!panel) return;
  const view = document.defaultView;
  const list = panel.querySelector('[data-design-list]');
  const status = panel.querySelector('[data-design-status]');
  const retry = panel.querySelector('[data-design-retry]');
  const start = panel.querySelector('[data-design-start]');
  const callout = panel.querySelector('[data-design-memory]');
  const filters = [...panel.querySelectorAll('[data-design-filter]')];
  const menu = document.querySelector('[data-account-menu]');
  let userId = null;
  let request = null;
  let cards = [];
  let filter = 'all';
  let state = 'idle';

  // Dùng nội dung văn bản khi tạo thẻ từ dữ liệu do máy chủ trả về.
  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function link(href, title) {
    const node = element('a', 'account-design-link', title);
    node.href = href;
    return node;
  }

  let closePreview;
  // Mở ảnh lớn từ thẻ đang chọn và dọn hộp xem khi người dùng đóng.
  function showPreview(image, button) {
    closePreview?.();
    const dialog = element('dialog', 'account-design-viewer');
    dialog.setAttribute('aria-label', image.alt);
    const close = element('button', 'account-action', 'Đóng');
    close.type = 'button';
    const dismiss = () => {
      button.append(image);
      dialog.remove();
      closePreview = null;
      button.focus();
    };
    closePreview = dismiss;
    close.addEventListener('click', dismiss);
    dialog.addEventListener('cancel', dismiss);
    dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(); });
    dialog.append(close, image);
    document.body.append(dialog);
    dialog.showModal();
  }

  const pending = new Map();
  let active = 0;
  // Giới hạn hai bản nháp dựng đồng thời để tránh làm chậm thao tác cuộn.
  async function nextDraft() {
    if (active >= 2 || !pending.size) return;
    const [media, draw] = pending.entries().next().value;
    pending.delete(media);
    active++;
    try { await draw(); }
    finally { active--; nextDraft(); }
  }
  // Chỉ giữ trong hàng đợi những thẻ đang ở gần vùng nhìn.
  const observer = view.IntersectionObserver && new view.IntersectionObserver(entries => {
    for (const entry of entries) {
      const media = entry.target;
      if (entry.isIntersecting && media.isConnected) {
        pending.set(media, media.drawDraft);
        nextDraft();
      } else pending.delete(media);
    }
  }, {rootMargin:'120px'});

  // Tạo thẻ theo loại thiết kế và vị trí trong danh sách.
  function designCard(card, index) {
    const ordered = card.status === 'ordered';
    const item = element('li', 'account-design-card');
    const preview = card.files.find(file => file.preview_url);
    const draft = card.status === 'draft';
    const media = element(preview || draft ? 'button' : 'div', 'account-design-media');
    if (preview || draft) {
      media.type = 'button';
      media.setAttribute('aria-label', `Xem ảnh ${card.product_name}`);
      const image = element('img', 'account-design-preview');
      image.alt = card.product_name;
      image.loading = index < 3 ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.fetchPriority = index < 3 ? 'high' : 'auto';
      // Xử lý riêng lỗi ảnh để các thẻ khác vẫn xem được bình thường.
      const failed = () => {
        if (image.closest('.account-design-viewer')) closePreview?.();
        media.textContent = 'Tải lại ảnh';
        media.setAttribute('aria-label', 'Tải lại ảnh');
      };
      let useFile = Boolean(preview);
      image.addEventListener('error', () => {
        if (draft && useFile && !signal.aborted) {
          useFile = false;
          if (image.closest('.account-design-viewer')) closePreview?.();
          draw();
        } else failed();
      });
      const signal = request.signal;
      // Dựng lại hình từ dữ liệu nháp khi cần ảnh xem trước.
      async function draw() {
        if (signal.aborted || media.disabled) return;
        observer?.unobserve(media);
        pending.delete(media);
        media.disabled = true;
        media.textContent = 'Đang tải ảnh…';
        try {
          let url = useFile ? preview.preview_url : null;
          if (!url) {
            const { renderDraft } = await import('./draft-preview.js');
            url = await renderDraft(card, signal);
          }
          if (signal.aborted) return;
          media.replaceChildren(image);
          media.setAttribute('aria-label', `Xem ảnh ${card.product_name}`);
          image.src = url;
        } catch {
          if (!signal.aborted) failed();
        } finally {
          media.disabled = false;
        }
      }
      // Mở bản xem lớn khi khách chọn vùng ảnh trên thẻ.
      media.addEventListener('click', () => {
        if (media.contains(image)) showPreview(image, media);
        else draw();
      });
      if (preview) draw();
      else {
        media.textContent = 'Xem bản nháp';
        media.drawDraft = draw;
        if (observer) observer.observe(media);
        else {
          pending.set(media, draw);
          nextDraft();
        }
      }
    } else media.textContent = 'Chưa có ảnh xem trước';
    const badge = element('span', `account-design-badge is-${card.status}`, ordered ? 'Đã đặt hàng' : 'Bản nháp');
    const body = element('div', 'account-design-body');
    body.append(badge, element('h2', 'account-design-name', card.product_name));
    if (card.physical_size) body.append(element('p', '', `Khổ ${card.physical_size}`));
    if (ordered && card.order_code) body.append(element('p', '', `Đơn hàng ${card.order_code}`));
    const date = formatDate(card.paid_at || card.ordered_at || card.updated_at);
    if (date) body.append(element('p', '', `${ordered ? (card.paid_at ? 'Thanh toán' : 'Đặt hàng') : 'Cập nhật'} ${date}`));
    const actions = element('div', 'account-design-actions');
    if (card.edit_url) actions.append(link(card.edit_url, 'Tiếp tục chỉnh sửa'));
    if (card.order_url) actions.append(link(card.order_url, 'Xem đơn hàng'));
    for (const file of card.files) {
      const suffix = file.component_no ? ` ${file.component_no}` : '';
      if (file.preview_url) actions.append(link(file.preview_url, `Xem ảnh${suffix}`));
      if (file.download_url) {
        const download = link(file.download_url, `Tải thành phẩm${suffix}`);
        download.download = `memoria-lab-thanh-pham${file.component_no ? `-${file.component_no}` : ''}.png`;
        actions.append(download);
      }
    }
    if (card.memory_url) actions.append(link(card.memory_url, card.memory_active ? 'Quản lý trang kỷ niệm' : 'Tạo trang kỷ niệm'));
    if (ordered && card.files.some(file => !file.download_url)) {
      body.append(element('p', '', 'Thành phẩm chưa sẵn sàng để tải.'));
    }
    if (actions.childElementCount) body.append(actions);
    item.append(media, body);
    return item;
  }

  // Áp dụng bộ lọc trước khi dựng danh sách và thông báo trống.
  function render() {
    const shown = filter === 'all' ? cards : cards.filter(card => card.status === filter);
    if (state !== 'ready') {
      observer?.disconnect();
      pending.clear();
      list.replaceChildren();
    }
    else if (!list.childElementCount) list.append(...cards.map(designCard));
    cards.forEach((card, index) => {
      list.children[index].hidden = filter !== 'all' && card.status !== filter;
    });
    retry.hidden = state !== 'error';
    start.hidden = state !== 'ready' || cards.length > 0;
    status.textContent = state === 'loading' ? 'Đang tải thiết kế…'
      : state === 'error' ? 'Chưa thể tải thiết kế. Vui lòng thử lại.'
      : state === 'ready' && !shown.length ? (cards.length ? 'Không có thiết kế trong mục này.' : 'Bạn chưa lưu thiết kế nào.') : '';
    status.hidden = !status.textContent;
    status.classList.toggle('account-profile-status--error', state === 'error');
    panel.toggleAttribute('aria-busy', state === 'loading');
    const memory = shown.find(card => card.memory_url && !card.memory_active);
    callout.hidden = !memory;
    if (memory) {
      callout.querySelector('[data-design-memory-name]').textContent = `Tạo trang kỷ niệm cho ${memory.product_name}.`;
      callout.querySelector('[data-design-memory-link]').href = memory.memory_url;
    }
  }

  // Tải thiết kế của người đang đăng nhập và xử lý lỗi có thể thử lại.
  async function load() {
    if (!userId || view.location.hash !== '#designs') return;
    closePreview?.();
    request?.abort();
    const current = new AbortController();
    request = current;
    cards = [];
    state = 'loading';
    render();
    try {
      const result = await apiRequest('designs/account', {
        cache: 'no-store',
        signal: AbortSignal.any([current.signal, AbortSignal.timeout(120000)]),
      });
      if (request !== current) return;
      if (!result?.success || !Array.isArray(result.data)) throw new Error('INVALID_DESIGN_LIST');
      cards = result.data;
      state = 'ready';
    } catch (error) {
      if (request !== current) return;
      if (error.status === 401) {
        document.dispatchEvent(new view.CustomEvent('memoria:auth-changed'));
      }
      state = 'error';
    }
    render();
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      filter = button.dataset.designFilter;
      for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
      render();
    });
  }
  // Cập nhật danh sách theo phiên để tránh hiển thị nháp của tài khoản trước.
  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.id ?? null;
    if (id === userId) return;
    closePreview?.();
    userId = id;
    request?.abort();
    request = null;
    cards = [];
    filter = 'all';
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.designFilter === 'all'));
    state = 'idle';
    render();
    load();
  });
  retry.addEventListener('click', load);
  // Theo dõi chuyển mục bằng đường dẫn và khi quay lại từ trang chỉnh sửa.
  view.addEventListener('hashchange', () => {
    closePreview?.();
    if (view.location.hash !== '#designs') {
      request?.abort();
      request = null;
      pending.clear();
      observer?.disconnect();
    }
    menu.setAttribute('aria-expanded', 'false');
    load();
  });
  view.addEventListener('pageshow', event => { if (event.persisted) load(); });
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
}
