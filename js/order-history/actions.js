import { apiRequest } from '../core/api-client.js';
import { requestVnpayUrl } from '../checkout/payment.js';
import { canPayAgain, listFinalAssets, listMemoryLinks } from '../payment-result/result.js';

export function orderActions(doc, order) {
  const node = (tag, text, css = '') => {
    const el = doc.createElement(tag);
    el.className = css;
    if (text) el.textContent = text;
    return el;
  };
  const panel = node('section', '', 'order-box order-tools');
  const link = (label, url) => {
    const a = node('a', label, 'order-link');
    a.href = url;
    return a;
  };
  const message = node('p', '', 'order-muted');
  message.setAttribute('role', 'status');
  const pay = node('button', 'Tiếp tục thanh toán', 'btn btn--primary');
  let busy = false;
  if (order.can_pay && canPayAgain(order)) {
    pay.type = 'button';
    panel.append(pay);
    pay.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      pay.disabled = true;
      message.textContent = 'Đang kết nối VNPay…';
      try {
        const url = await requestVnpayUrl(order.order_id);
        if (panel.isConnected) doc.defaultView.location.assign(url);
      } catch (error) {
        message.textContent = error.message;
        busy = false;
        pay.disabled = false;
      }
    });
  }

  if (order.payment_status === 'paid' && order.order_status !== 'cancelled') {
    for (const asset of listFinalAssets(order)) {
      const box = node('div', '', 'order-file');
      const state = node('span', 'Đang chuẩn bị ảnh thành phẩm', 'order-muted');
      box.append(node('strong', asset.label), state);
      panel.append(box);
      if (!asset.url || !doc.defaultView?.fetch) continue;
      doc.defaultView.fetch(asset.url, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' })
        .then(response => {
          if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) return;
          const preview = node('details');
          const img = node('img');
          img.alt = asset.label;
          preview.append(node('summary', 'Xem thành phẩm'), img);
          preview.addEventListener('toggle', () => {
            if (preview.open && !img.src) img.src = asset.url;
          });
          const download = link('Tải thành phẩm', asset.url);
          download.download = '';
          img.onerror = () => box.replaceChildren(node('span', 'Không tải được ảnh. Vui lòng tải lại trang.'));
          state.replaceWith(preview, download);
        }).catch(() => { state.textContent = 'Chưa kiểm tra được ảnh. Vui lòng tải lại trang.'; });
    }
    for (const memory of listMemoryLinks(order)) {
      const box = node('div', '', 'order-file');
      const edit = link('Tạo hoặc quản lý trang kỷ niệm', memory.href);
      box.append(node('strong', memory.label), edit);
      panel.append(box);
      apiRequest('memories/editor/' + memory.orderItemId, { cache: 'no-store' }).then(({ data }) => {
        edit.textContent = data.has_content ? 'Quản lý trang kỷ niệm' : 'Tạo trang kỷ niệm';
        if (data.has_content) box.append(link('Xem trang kỷ niệm', 'memory.html?order_item_id=' + memory.orderItemId));
      }).catch(() => { /* Giữ đường dẫn tới màn quản lý để khách thử lại. */ });
    }
  }

  if (!panel.childElementCount) return doc.createDocumentFragment();
  panel.append(message);
  return panel;
}
