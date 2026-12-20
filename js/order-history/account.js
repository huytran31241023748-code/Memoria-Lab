import { loadOrderHistory } from './list.js';
import { loadOrderDetail } from './detail.js';
import { createOrderViews } from './render.js';
import { orderStage, orderHasReview } from './presentation.js';
import { apiRequest } from '../core/api-client.js';
import { openReviewDialog } from './review-dialog.js';
import { requestVnpayUrl } from '../checkout/payment.js';

export function mountAccountOrders(document) {
  const section = document.getElementById('orders');
  if (!section) return;
  const view = document.defaultView;
  const list = section.querySelector('[data-orders-list]');
  const detail = section.querySelector('[data-orders-detail]');
  const status = section.querySelector('[data-orders-status]');
  const summary = section.querySelector('[data-orders-summary]');
  const retry = section.querySelector('[data-orders-retry]');
  const more = section.querySelector('[data-orders-more]');
  const listHeading = section.querySelector('[data-orders-heading]');
  let openDialog = null;
  const views = createOrderViews(document, (order, item) => {
    openDialog?.close();
    const sessionUser = userId;
    openDialog = openReviewDialog(document, order, item, { review: item.review || null, onSaved: review => {
      if (userId !== sessionUser) return;
      item.review = review;
      item.review_id = review.review_id;
      if (route === '#orders') renderList();
      else detail.replaceChildren(views.detail({order, shipment: order.currentShipment, shippingUnavailable: order.shippingUnavailable}));
    }});
  }, {
    async requestPayUrl(orderId) {
      const sessionUser = userId;
      // Chỉ tiếp tục thanh toán nếu khách vẫn ở đúng tài khoản và đúng trang chi tiết đơn.
      const active = () => userId === sessionUser && view.location.hash === `#orders/${orderId}`;
      const fresh = await apiRequest(`orders/${orderId}`, { cache: 'no-store' });
      if (!fresh?.success || fresh.data?.order_id !== orderId || fresh.data?.can_pay !== true || !active()) {
        throw Object.assign(new Error('Đơn không còn ở trạng thái có thể thanh toán.'), { code: 'ORDER_NOT_PAYABLE' });
      }
      const url = await requestVnpayUrl(orderId);
      if (!active()) throw Object.assign(new Error('Phiên hoặc trang đơn đã thay đổi.'), { code: 'ORDER_NOT_PAYABLE' });
      return url;
    },
    async onCancel(order, reason) {
      const sessionUser = userId;
      const result = await apiRequest(`orders/${order.order_id}/cancel`, {method:'POST',body:JSON.stringify({reason})});
      if (!result?.success || result.data?.cancel_request?.status !== 'pending') throw new Error('CANCEL_FAILED');
      // Tránh tải lại đơn vừa hủy khi khách đã chuyển sang trang khác.
      if (userId === sessionUser && route === `#orders/${order.order_id}`) await load();
    },
    async onCancelUnpaid(order) {
      const sessionUser = userId;
      const result = await apiRequest(`orders/${order.order_id}/cancel-unpaid`, {method:'POST',body:'{}'});
      if (!result?.success || result.data?.order_status !== 'cancelled') throw new Error('CANCEL_FAILED');
      if (userId === sessionUser && route === `#orders/${order.order_id}`) await load();
    },
  });
  let userId = null;
  let controller = null;
  let summaries = [];
  let cards = [];
  let filter = 'all';
  let state = 'idle';
  let failureMessage = '';
  let route = null;

  function say(message) {
    status.textContent = message;
    status.hidden = !message;
  }
  function clear() {
    openDialog?.close();
    openDialog = null;
    list.replaceChildren();
    detail.replaceChildren();
    summary.textContent = '';
    summaries = [];
    cards = [];
    more.hidden = true;
    retry.hidden = true;
    say('');
  }
  function renderList() {
    const shown = filter === 'all' ? cards : cards.filter(card => filter === 'reviewed' ? orderHasReview(card.order) : orderStage(card.order, card.shipment).key === filter);
    list.replaceChildren(...shown.map(views.card));
    summary.textContent = summaries.length ? `Đã tải ${cards.length}/${summaries.length} đơn hàng.` : '';
    more.hidden = cards.length >= summaries.length || state === 'loading';
    retry.hidden = state !== 'error';
    section.setAttribute('aria-busy', String(state === 'loading'));
    say(state === 'loading' ? 'Đang tải đơn hàng…' : state === 'error' ? failureMessage
      : !shown.length ? (cards.length ? 'Chưa có đơn trong mục này ở các đơn đã tải.' : 'Bạn chưa có đơn hàng nào.') : '');
  }
  function currentRequest() {
    // Dừng yêu cầu cũ trước khi tạo tín hiệu hủy cho lần tải mới.
    controller?.abort();
    controller = new AbortController();
    return { controller, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]) };
  }
  function handleError(error) {
    if (error.status === 401) {
      clear();
      userId = null;
      document.dispatchEvent(new view.CustomEvent('memoria:auth-changed'));
    }
    failureMessage = error.status === 404 ? 'Không tìm thấy đơn hàng.'
      : error.status === 403 ? 'Bạn không có quyền xem đơn hàng này.' : 'Chưa tải được đơn hàng. Vui lòng thử lại.';
    state = 'error';
    retry.hidden = false;
    section.setAttribute('aria-busy', 'false');
    say(failureMessage);
  }
  async function loadReviews(order, signal) {
    try {
      const reviews = await apiRequest(`reviews/orders/${order.order_id}/mine`, {signal, cache:'no-store'});
      if (!reviews?.success || !Array.isArray(reviews.data?.reviews)) throw new Error('INVALID_REVIEWS');
      // Ghép đánh giá theo mã dòng đơn để phân biệt các sản phẩm trùng tên.
      const byItem = new Map(reviews.data.reviews.map(review => [review.order_item_id, review]));
      for (const item of order.items) {
        item.review = byItem.get(item.order_item_id) || null;
        item.review_id = item.review?.review_id || null;
      }
      order.reviewUnavailable = false;
    } catch (error) {
      if (signal.aborted || error.status === 401 || error.status === 403) throw error;
      order.reviewUnavailable = true;
    }
  }
  async function nextBatch(request) {
    // Mỗi lần tải thêm tối đa sáu đơn tính từ số thẻ đã hiển thị.
    const batch = summaries.slice(cards.length, cards.length + 6);
    let nextIndex = 0;
    const result = new Array(batch.length);
    async function worker() {
      while (nextIndex < batch.length && !request.signal.aborted) {
        const index = nextIndex++;
        const item = batch[index];
        // Giữ vị trí ban đầu của từng đơn dù các yêu cầu chi tiết có thể hoàn tất khác thứ tự.
        try {
          result[index] = await loadOrderDetail({ orderId: item.order_id, signal: request.signal });
          // Chỉ tải đánh giá cho đơn đã hoàn thành.
          if (result[index].order.order_status === 'completed') await loadReviews(result[index].order, request.signal);
        } catch (error) {
          if (request.signal.aborted || error.status === 401 || error.status === 403) throw error;
          result[index] = { order: item, detailUnavailable: true };
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, batch.length) }, worker));
    if (request.controller !== controller) return;
    cards.push(...result);
    state = 'ready';
    renderList();
  }
  async function load() {
    route = view.location.hash;
    const inOrders = route === '#orders' || route.startsWith('#orders/');
    section.hidden = !inOrders;
    if (!inOrders || !userId) {
      controller?.abort();
      controller = null;
      clear();
      return;
    }
    clear();
    const request = currentRequest();
    const isList = route === '#orders';
    section.querySelector('[data-orders-back]').hidden = isList;
    listHeading.hidden = !isList;
    detail.hidden = isList;
    list.hidden = !isList;
    retry.hidden = true;
    state = 'loading';
    section.setAttribute('aria-busy', 'true');
    say('Đang tải đơn hàng…');
    try {
      if (isList) {
        const loaded = await loadOrderHistory({ signal: request.signal });
        if (request.controller !== controller) return;
        summaries = loaded;
        await nextBatch(request);
      } else {
        const match = /^#orders\/([1-9]\d*)$/.exec(route);
        const orderId = Number(match?.[1]);
        if (!Number.isSafeInteger(orderId) || orderId > 2147483647) throw Object.assign(new Error(), { status: 404 });
        const result = await loadOrderDetail({ orderId, signal: request.signal });
        if (request.controller !== controller) return;
        await loadReviews(result.order, request.signal);
        if (request.controller !== controller) return;
        result.order.currentShipment = result.shipment;
        result.order.shippingUnavailable = result.shippingUnavailable;
        detail.replaceChildren(views.detail(result));
        state = 'ready';
        say('');
        section.setAttribute('aria-busy', 'false');
      }
    } catch (error) {
      if (request.controller === controller) handleError(error);
    }
  }
  for (const button of section.querySelectorAll('[data-order-filter]')) {
    button.addEventListener('click', () => {
      filter = button.dataset.orderFilter;
      for (const option of section.querySelectorAll('[data-order-filter]')) {
        option.setAttribute('aria-pressed', String(option === button));
      }
      renderList();
    });
  }
  more.addEventListener('click', async () => {
    if (state === 'loading') return;
    state = 'loading';
    renderList();
    const request = currentRequest();
    try { await nextBatch(request); }
    catch (error) { if (request.controller === controller) handleError(error); }
  });
  retry.addEventListener('click', load);
  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.role === 'admin' ? null : event.detail?.id ?? null;
    if (id === userId) return;
    userId = id;
    filter = 'all';
    for (const button of section.querySelectorAll('[data-order-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.orderFilter === filter));
    }
    load();
  });
  view.addEventListener('hashchange', load);
  view.addEventListener('pageshow', event => { if (event.persisted) load(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && route?.startsWith('#orders') && state !== 'loading') load();
  });
}
