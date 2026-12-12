import { apiRequest } from '../core/api-client.js';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const formatDate = value => value ? dateFormat.format(new Date(value)) : '';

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

  function designCard(card) {
    const ordered = card.status === 'ordered';
    const item = element('li', 'account-design-card');
    const media = element('div', 'account-design-media');
    const preview = card.files.find(file => file.preview_url);
    if (preview) {
      const image = element('img', 'account-design-preview');
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => image.remove());
      image.src = preview.preview_url;
      media.append(image);
    }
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

  function render() {
    const shown = filter === 'all' ? cards : cards.filter(card => card.status === filter);
    list.replaceChildren(...shown.map(designCard));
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

  async function load() {
    if (!userId || view.location.hash !== '#designs') return;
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
  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.id ?? null;
    if (id === userId) return;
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
  view.addEventListener('hashchange', () => {
    menu.setAttribute('aria-expanded', 'false');
    load();
  });
  view.addEventListener('pageshow', event => { if (event.persisted) load(); });
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
}
