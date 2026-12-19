import { apiRequest } from '../core/api-client.js';
import { requestVnpayUrl } from '../checkout/payment.js';
import { canPayAgain, listFinalAssets, listMemoryLinks } from '../payment-result/result.js';
import { appendCancellation } from './cancellation.js';

export function orderActions(doc, order, { requestPayUrl = requestVnpayUrl, onCancel, onCancelUnpaid } = {}) {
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
  // Chỉ cho thanh toán lại khi cả dữ liệu đơn và điều kiện trên giao diện đều cho phép.
  if (order.can_pay && canPayAgain(order)) {
    pay.type = 'button';
    panel.append(pay);
    pay.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      pay.disabled = true;
      if (cancelButton) cancelButton.disabled = true;
      message.textContent = 'Đang kết nối VNPay…';
      try {
        const url = await requestPayUrl(order.order_id);
        if (panel.isConnected) doc.defaultView.location.assign(url);
      } catch (error) {
        const terminal = ['ORDER_ALREADY_PAID', 'PAYMENT_WINDOW_EXPIRED', 'ORDER_NOT_PAYABLE',
          'PAYMENT_UNDER_REVIEW', 'ORDER_NOT_FOUND', 'PAYMENT_METHOD_MISMATCH'].includes(error?.code)
          || error?.status === 401 || error?.status === 403;
        message.textContent = error?.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
          : error?.status === 403 ? 'Bạn không còn quyền thanh toán đơn này.'
            : error?.message || 'Chưa kết nối được VNPay. Vui lòng thử lại.';
        if (terminal) message.textContent += ' Hãy tải lại chi tiết đơn để xem trạng thái mới.';
        busy = false;
        pay.disabled = terminal;
        if (cancelButton) cancelButton.disabled = terminal;
      }
    });
  }

  // Giao việc chọn cách hủy cho thành phần xử lý hủy đơn.
  const cancelButton = appendCancellation(doc, panel, order, { onCancel, onCancelUnpaid });

  // Chỉ hiện phần thành phẩm khi đơn đã thanh toán và chưa bị hủy.
  if (order.payment_status === 'paid' && order.order_status !== 'cancelled') {
    for (const asset of listFinalAssets(order)) {
      const box = node('div', '', 'order-file');
      const state = node('span', 'Đang chuẩn bị ảnh thành phẩm', 'order-muted');
      box.append(node('strong', asset.label), state);
      panel.append(box);
      if (!asset.url || !doc.defaultView?.fetch) continue;
      const retry = node('button', 'Kiểm tra lại ảnh', 'order-link');
      retry.type = 'button'; retry.hidden = true; box.append(retry);
      let probing = false;
      const check = () => {
        if (probing) return;
        probing = true; retry.disabled = true;
        // Dùng HEAD để kiểm tra tệp mà không tải toàn bộ nội dung.
        return doc.defaultView.fetch(asset.url, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(10000) })
        .then(response => {
          if (!response.ok) {
            state.textContent = response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
              : response.status === 403 ? 'Bạn không có quyền tải thành phẩm này.'
                : response.status === 409 ? 'Đang chuẩn bị ảnh thành phẩm'
                  : response.status === 404 ? 'Chưa tìm thấy file thành phẩm. Vui lòng kiểm tra lại.'
                    : 'Chưa kiểm tra được ảnh do lỗi máy chủ. Vui lòng thử lại.';
            retry.hidden = response.status === 401 || response.status === 403;
            return;
          }
          if (!response.headers.get('content-type')?.startsWith('image/')) {
            state.textContent = 'Phản hồi ảnh không hợp lệ. Vui lòng kiểm tra lại.';
            retry.hidden = false;
            return;
          }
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
          retry.hidden = true;
        }).catch(() => {
          state.textContent = 'Chưa kiểm tra được ảnh. Vui lòng thử lại.';
          retry.hidden = false;
        }).finally(() => { probing = false; retry.disabled = false; });
      };
      retry.addEventListener('click', check);
      check();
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
