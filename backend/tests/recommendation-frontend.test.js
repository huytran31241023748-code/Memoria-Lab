// Vũ Huy: kiểm thử giao diện "Dành riêng cho bạn" và bộ ghi sự kiện bằng jsdom.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const SECTION = `<section data-home-recommendation id="home-recommendation"><h2 data-reco-title></h2>
  <p data-reco-description></p><div data-reco-list><p>Đang chọn gợi ý…</p></div></section>`;
const tick = (ms = 20) => new Promise(resolve => setTimeout(resolve, ms));

function page(url, body, { fetchImpl, navigatorProps = {} } = {}) {
  const dom = new JSDOM(`<!DOCTYPE html><body>${body}</body>`, { url, runScripts: 'outside-only' });
  const { window } = dom;
  const requests = [];
  window.fetch = async (target, options = {}) => {
    requests.push({ target, options, body: options.body ? JSON.parse(options.body) : null });
    return fetchImpl ? fetchImpl(target, options) : new Response('{"success":true,"data":{"recorded":true}}', { status: 202 });
  };
  for (const [key, value] of Object.entries(navigatorProps)) Object.defineProperty(window.navigator, key, { value, configurable: true });
  return { dom, window, requests };
}

function cardFactory(window) {
  return product => {
    const card = window.document.createElement('article');
    card.className = 'product-card';
    card.dataset.productId = String(product.id);
    card.innerHTML = '<a class="product-card__img-box" href="#"></a><div class="product-card__body"><h3><a class="product-card__title-link" href="#"></a></h3></div>';
    card.querySelector('.product-card__title-link').textContent = product.name;
    return card;
  };
}

const UI = ['js/recommendation/recommendation-api.js', 'js/recommendation/recommendation-ui.js'];
const loadUi = window => UI.forEach(file => window.eval(read(file)));
const apiItem = (id, name, reason, reasonCode, extra = {}) => ({ productId: id, name, price: 1000, image: extra.image ?? '', detailUrl: `product-detail.html?id=${id}`, reason, reasonCode, product: { id, name, image: extra.image ?? '' } });

test('trang chủ hiển thị gợi ý theo trạng thái server, kèm lý do dạng chữ, có trạng thái đang tải', async () => {
  const data = {
    strategy: 'personalized', state: 'interest', title: 'Dựa trên những gì bạn quan tâm', description: 'Những sản phẩm được lựa chọn dựa trên điều bạn quan tâm.',
    items: [apiItem(4, 'Khung tranh', 'Vì bạn đã tìm “<b>khung</b>”', 'search'), apiItem(9, 'Sản phẩm mới', 'Được nhiều khách chọn mua gần đây', 'popular', { image: 'images/new.webp' })],
  };
  let release;
  const { window, requests } = page('http://localhost:3210/', SECTION, {
    fetchImpl: async () => { await new Promise(resolve => { release = resolve; }); return Response.json({ success: true, data }); },
  });
  window.products = [{ id: 4, name: 'Khung tĩnh', image: 'images/frame.webp' }];
  window.createProductCard = cardFactory(window);
  loadUi(window);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  await tick();
  const section = window.document.querySelector('[data-home-recommendation]');
  assert.equal(section.getAttribute('aria-busy'), 'true');
  assert.equal(section.querySelectorAll('.home-recommendation__skeleton').length, 4);
  assert.equal(requests[0].target, '/api/recommendations?limit=4');
  assert.equal(requests[0].options.credentials, 'same-origin');
  assert.ok(requests[0].options.signal, 'có giới hạn thời gian');
  release();
  await tick();

  assert.equal(section.hidden, false);
  assert.equal(section.dataset.state, 'interest');
  assert.equal(section.querySelector('[data-reco-title]').textContent, 'Dựa trên những gì bạn quan tâm');
  const cards = [...section.querySelectorAll('[data-reco-product]')];
  assert.deepEqual(cards.map(card => card.dataset.recoProduct), ['4', '9']);
  const reason = cards[0].querySelector('.home-recommendation__reason');
  assert.equal(reason.textContent, 'Vì bạn đã tìm “<b>khung</b>”');
  assert.equal(reason.querySelector('b'), null, 'lý do hiển thị dạng chữ, không chèn HTML');
  assert.ok(!section.textContent.match(/score|điểm số|AI/i), 'không lộ điểm kỹ thuật hay nhãn AI');
  assert.ok(window.products.some(product => product.id === 9), 'nút Thêm vào giỏ tìm được sản phẩm mới');
  assert.equal(window.products.find(product => product.id === 4).image, 'images/frame.webp');
  assert.equal(section.hasAttribute('aria-busy'), false);
  assert.equal(section.querySelector('.home-recommendation__skeleton'), null);
});

test('khách mới và khách đã mua nhận tiêu đề riêng; danh sách rỗng hiện thông báo', async () => {
  for (const [state, title] of [['new', 'Khám phá những món quà dành cho bạn'], ['purchase', 'Gợi ý tiếp theo dành cho bạn']]) {
    const view = page('http://localhost:3210/', SECTION, {
      fetchImpl: async () => Response.json({ success: true, data: { strategy: 'x', state, title, description: 'd', items: [apiItem(1, 'A', 'r', 'popular')] } }),
    });
    view.window.createProductCard = cardFactory(view.window);
    loadUi(view.window);
    view.window.document.dispatchEvent(new view.window.Event('DOMContentLoaded'));
    await tick();
    assert.equal(view.window.document.querySelector('[data-reco-title]').textContent, title);
    assert.equal(view.window.document.querySelector('[data-home-recommendation]').dataset.state, state);
  }
  const empty = page('http://localhost:3210/', SECTION, {
    fetchImpl: async () => Response.json({ success: true, data: { strategy: 'popular', state: 'new', title: 'T', description: 'd', items: [] } }),
  });
  empty.window.createProductCard = cardFactory(empty.window);
  loadUi(empty.window);
  empty.window.document.dispatchEvent(new empty.window.Event('DOMContentLoaded'));
  await tick();
  assert.equal(empty.window.document.querySelector('[data-home-recommendation]').hidden, false);
  assert.match(empty.window.document.querySelector('[data-reco-list]').textContent, /chưa có gợi ý phù hợp/i);
});

test('API lỗi: dự phòng bằng danh mục trên trang (không ghi lý do cá nhân); không có danh mục thì ẩn khối', async () => {
  const failed = page('http://localhost:3210/', SECTION, {
    fetchImpl: async () => Response.json({ success: false, error: { code: 'RECOMMENDATION_UNAVAILABLE' } }, { status: 503 }),
  });
  failed.window.products = [{ id: 1, name: 'A', image: 'a.webp' }, { id: 2, name: 'B', image: 'b.webp' }];
  failed.window.createProductCard = cardFactory(failed.window);
  loadUi(failed.window);
  failed.window.document.dispatchEvent(new failed.window.Event('DOMContentLoaded'));
  await tick();
  const section = failed.window.document.querySelector('[data-home-recommendation]');
  assert.equal(section.hidden, false);
  assert.equal(section.dataset.state, 'offline');
  assert.deepEqual([...section.querySelectorAll('.home-recommendation__reason')].map(node => node.textContent), ['Gợi ý để bạn khám phá', 'Gợi ý để bạn khám phá']);

  const none = page('http://localhost:3210/', SECTION, { fetchImpl: async () => { throw new TypeError('network'); } });
  none.window.createProductCard = cardFactory(none.window);
  loadUi(none.window);
  none.window.document.dispatchEvent(new none.window.Event('DOMContentLoaded'));
  await tick();
  assert.equal(none.window.document.querySelector('[data-home-recommendation]').hidden, true);
});

test('tracker ghi tìm kiếm (form và ?q=), ghi lượt xem chi tiết, không gửi lặp', async () => {
  const list = page('http://localhost:3210/products.html?q=%20thi%E1%BB%87p%20', `<form id="product-search-form"><input id="product-search" value="khung gỗ"></form>`);
  list.window.eval(read('js/recommendation/recommendation-tracking.js'));
  list.window.document.dispatchEvent(new list.window.Event('DOMContentLoaded'));
  const form = list.window.document.getElementById('product-search-form');
  form.addEventListener('submit', event => event.preventDefault());
  form.dispatchEvent(new list.window.Event('submit', { bubbles: true, cancelable: true }));
  form.dispatchEvent(new list.window.Event('submit', { bubbles: true, cancelable: true }));
  list.window.document.getElementById('product-search').value = 'k';
  form.dispatchEvent(new list.window.Event('submit', { bubbles: true, cancelable: true }));
  await tick();
  assert.deepEqual(list.requests.map(request => request.body), [{ eventType: 'search', searchTerm: 'thiệp' }, { eventType: 'search', searchTerm: 'khung gỗ' }]);

  const detail = page('http://localhost:3210/product-detail.html?id=6', '');
  detail.window.eval(read('js/recommendation/recommendation-tracking.js'));
  detail.window.document.dispatchEvent(new detail.window.Event('DOMContentLoaded'));
  await tick();
  assert.deepEqual(detail.requests.map(request => request.body), [{ eventType: 'view', productId: 6 }]);

  const bad = page('http://localhost:3210/product-detail.html?id=6abc', '');
  bad.window.eval(read('js/recommendation/recommendation-tracking.js'));
  bad.window.document.dispatchEvent(new bad.window.Event('DOMContentLoaded'));
  await tick();
  assert.equal(bad.requests.length, 0);
});

test('tôn trọng Global Privacy Control: không gửi sự kiện nào', async () => {
  const detail = page('http://localhost:3210/product-detail.html?id=6', '', { navigatorProps: { globalPrivacyControl: true } });
  detail.window.eval(read('js/recommendation/recommendation-tracking.js'));
  detail.window.document.dispatchEvent(new detail.window.Event('DOMContentLoaded'));
  assert.equal(await detail.window.MemoriaRecommendation.track('search', { searchTerm: 'khung' }), false);
  await tick();
  assert.equal(detail.requests.length, 0);
});

test('ghi cart_add khi giỏ tăng số lượng và wishlist_add khi bật yêu thích, chỉ lắng nghe module khác', async () => {
  const body = '<button data-wishlist-button="3" aria-pressed="false">♡</button><button data-wishlist-button="5" aria-pressed="true">♥</button>';
  const view = page('http://localhost:3210/products.html', body);
  view.window.localStorage.setItem('memoria_cart', JSON.stringify([{ productId: 4, quantity: 1 }]));
  view.window.eval(read('js/recommendation/recommendation-tracking.js'));
  const cart = items => view.window.dispatchEvent(new view.window.CustomEvent('cartUpdated', { detail: { cart: items } }));
  cart([{ productId: 4, quantity: 1 }, { productId: 6, quantity: 1 }]);
  cart([{ productId: 4, quantity: 1 }]);
  cart([{ productId: 4, quantity: 2 }]);
  // Nút yêu thích của module khác chặn lan truyền: tracker vẫn thấy nhờ pha capture.
  const [off, on] = view.window.document.querySelectorAll('[data-wishlist-button]');
  for (const button of [off, on]) {
    button.addEventListener('click', event => {
      event.stopPropagation();
      button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      view.window.document.dispatchEvent(new view.window.CustomEvent('memoria:wishlist-change'));
    });
    button.click();
  }
  await tick();
  assert.deepEqual(view.requests.map(request => request.body), [
    { eventType: 'cart_add', productId: 6 },
    { eventType: 'cart_add', productId: 4 },
    { eventType: 'wishlist_add', productId: 3 },
  ], 'bỏ lượt bỏ yêu thích (SP5) và lượt giảm giỏ');
});

test('tích hợp trang: chỉ bổ sung khối/script, giữ nguyên khu Sản phẩm nổi bật và thứ tự nạp', () => {
  const index = read('index.html');
  assert.match(index, /id="home-recommendation"/);
  assert.match(index, /id="featured-product-list"/);
  const at = file => index.indexOf(file);
  assert.ok(at('js/render-products.js') < at('js/recommendation/recommendation-ui.js'));
  assert.ok(at('js/recommendation/recommendation-api.js') < at('js/recommendation/recommendation-ui.js'));
  assert.ok(at('js/recommendation/recommendation-tracking.js') > 0);
  assert.ok(at('css/home-recommendation.css') > 0);
  assert.ok(at('id="home-recommendation"') < at('id="featured-products"'));
  for (const file of ['products.html', 'product-detail.html']) assert.match(read(file), /js\/recommendation\/recommendation-tracking\.js/);
});
