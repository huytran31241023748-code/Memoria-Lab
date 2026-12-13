import { stages, orderStage, dateLabel, moneyLabel, paymentLabel, shippingLabel, hasReview, orderHasReview } from './presentation.js';

export function createOrderViews(document, onReview = () => {}, actions = {}) {
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className;
    if (text != null) element.textContent = String(text);
    return element;
  };
  const link = (href, text, className = 'order-link') => {
    const element = node('a', className, text);
    element.href = href;
    return element;
  };
  const note = text => node('p', 'order-muted', text);
  const labeled = (label, value) => {
    const line = node('p', 'order-muted order-detail-line', `${label} `);
    line.append(node('strong', '', value || '—'));
    return line;
  };
  const stepIcons = {
    awaiting_payment: ['M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', 'M10 7h4', 'M2 17h4l3 2h6l5-3c1-1 0-2-1-2l-4 1H9', 'M2 16v4h4v-4z'],
    approved: ['M3 21h18V9l-6 3V9l-5 3V4H4v17', 'M4 7h6', 'M7 16h2m3 0h2m3 0h1'],
    in_production: ['M12 3 3 7.5l9 4.5 9-4.5L12 3Z', 'M3 7.5v9L12 21l9-4.5v-9', 'M12 12v9', 'M3 7.5 1 11l4 2 2-3', 'M21 7.5 23 11l-4 2-2-3'],
    handed_over: ['M3 6h11v10H3z', 'M14 10h4l3 3v3h-7z', 'M7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
    completed: ['M5 12l4 4L19 6'],
  };
  function progressIcon(key) {
    const circle = node('span', 'order-progress__icon');
    circle.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
    for (const shape of (stepIcons[key] || [])) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', shape); svg.append(path);
    }
    circle.append(svg); return circle;
  }
  function badge(order, shipment) {
    const stage = orderStage(order, shipment);
    return node('span', 'order-badge order-badge--' + stage.key, stage.label);
  }
  function products(order, detailed) {
    const list = node('ul', 'order-products');
    for (const item of order.items || []) {
      const row = node('li', 'order-product');
      const imageBox = node('div', 'order-product-image');
      const versions = item.components?.length ? item.components : [item];
      const preview = versions.find(version => version.preview_file_id && version.design_id && version.version_id);
      if (preview) {
        const image = node('img', '', '');
        image.alt = '';
        image.loading = 'lazy';
        image.addEventListener('error', () => image.remove());
        image.src = `/api/designs/${Number(preview.design_id)}/assets/${Number(preview.version_id)}/preview`;
        imageBox.append(image);
      }
      const content = node('div', 'order-product-info');
      content.append(node('h3', '', item.product_name));
      const specs = item.specs || {};
      const size = specs.physical_size || specs.size;
      if (typeof size === 'string') content.append(note(size));
      if (Array.isArray(item.options)) {
        const options = item.options.map(option => typeof option === 'string' ? option : option?.label || option?.value_label || option?.name).filter(value => typeof value === 'string');
        if (options.length) content.append(note(options.join(' · ')));
      }
      if (item.personal_note) content.append(note(item.personal_note));
      const price = node('div', 'order-product-price');
      price.append(node('strong', '', moneyLabel(item.line_total)), note(`${moneyLabel(item.unit_price)} × ${item.quantity}`));
      if (detailed) {
        for (const [index, version] of versions.entries()) {
          if (version.preview_file_id && version.design_id && version.version_id) {
            content.append(link(`/api/designs/${Number(version.design_id)}/assets/${Number(version.version_id)}/preview`, versions.length > 1 ? `Xem thiết kế ${index + 1}` : 'Xem thiết kế'));
          }
        }
        if (hasReview(item)) {
          const reviewed = node('button', 'account-action', 'Xem đánh giá');
          reviewed.type = 'button'; reviewed.addEventListener('click', () => onReview(order, item));
          content.append(reviewed, node('span', 'order-reviewed', 'Đã đánh giá'));
          if (item.review?.rating) price.append(node('p', 'order-reviewed', `★ ${item.review.rating} / 5`));
        } else if (order.order_status === 'completed' && !order.reviewUnavailable) {
          const button = node('button', 'account-action', 'Đánh giá');
          button.type = 'button'; button.addEventListener('click', () => onReview(order, item));
          content.append(button);
        }
      }
      row.append(imageBox, content, price);
      list.append(row);
    }
    return list;
  }
  function card({ order, shipment, detailUnavailable, shippingUnavailable }) {
    const article = node('article', 'order-card');
    const header = node('header', 'order-card-head');
    const identity = node('div', '');
    identity.append(node('h2', '', '#' + order.order_code), note('Ngày đặt ' + dateLabel(order.created_at)));
    const reviewed = orderHasReview(order);
    header.append(identity, reviewed ? node('span', 'order-badge order-badge--reviewed', '★ Đã đánh giá') : badge(order, shipment));
    article.append(header, note(paymentLabel(order)));
    if (order.order_status === 'completed' && order.reviewUnavailable) article.append(note('Chưa tải được trạng thái đánh giá. Mở chi tiết để thử lại.'));
    const remaining = order.order_status === 'completed' && !order.reviewUnavailable && Array.isArray(order.items)
      ? order.items.filter(item => !hasReview(item)) : [];
    if (remaining.length) article.append(node('p', 'order-review-callout', '★  Đơn hàng đã hoàn thành! Hãy chia sẻ đánh giá của bạn về sản phẩm.'));
    if (detailUnavailable) article.append(note('Chưa tải được danh sách sản phẩm. Mở chi tiết để thử lại.'));
    else article.append(products(order, false));
    if (shippingUnavailable) article.append(note('Chưa tải được vận chuyển.'));
    const footer = node('footer', 'order-card-foot');
    const total = node('p', '', 'Tổng cộng ');
    total.append(node('strong', '', moneyLabel(order.grand_total)));
    const actions = node('div', 'order-card-actions');
    if (order.order_status === 'completed' && !order.reviewUnavailable && Array.isArray(order.items) && order.items.length) {
      const target = remaining[0] || order.items.find(hasReview);
      const button = node('button', 'order-card-review', remaining.length ? '★ Đánh giá' : '★ Xem đánh giá');
      button.type = 'button'; button.dataset.cardReview = '';
      button.addEventListener('click', () => onReview(order, target));
      actions.append(button);
    }
    actions.append(link('#orders/' + order.order_id, 'Xem chi tiết', 'btn btn--primary'));
    footer.append(total, actions);
    article.append(footer);
    return article;
  }
  function detail({ order, shipment, shippingUnavailable }) {
    const fragment = document.createDocumentFragment();
    const heading = node('div', 'order-detail-heading');
    heading.append(node('h1', '', 'Đơn hàng #' + order.order_code), note('Ngày đặt ' + dateLabel(order.created_at)), badge(order, shipment), note(paymentLabel(order)));
    fragment.append(heading);
    if (['awaiting_payment', 'approved'].includes(order.order_status)) {
      const area = node('section', 'order-box');
      const feedback = note(''); feedback.setAttribute('role', 'status');
      if (order.cancel_request?.status === 'pending') area.append(note('Yêu cầu hủy đang chờ cửa hàng xử lý. Đơn chưa bị hủy.'));
      if (order.can_pay === true) {
        const pay = node('button', 'btn btn--primary', 'Thanh toán lại'); pay.type = 'button';
        pay.addEventListener('click', async () => {
          pay.disabled = true; feedback.textContent = 'Đang chuyển sang thanh toán…';
          try { await actions.onPay(order); }
          catch { feedback.textContent = 'Không thể thanh toán lúc này. Vui lòng tải lại đơn và thử lại.'; pay.disabled = false; }
        });
        area.append(pay);
      }
      if (order.can_request_cancel === true && (order.order_status !== 'awaiting_payment' || order.payment_status === 'unpaid')) {
        const toggle = node('button', 'account-action', order.order_status === 'approved' ? 'Hủy yêu cầu đặt in' : 'Hủy thanh toán'); toggle.type = 'button';
        toggle.addEventListener('click', () => {
          const dialog = document.createElement('dialog');
          dialog.style.cssText = 'border:1px solid #e8cbd2;border-radius:12px;padding:24px;max-width:calc(100% - 32px);color:#35292c;box-shadow:0 12px 40px #0003';
          const title=node('h2','',order.order_status==='approved'?'Gửi yêu cầu hủy đặt in?':'Bạn muốn hủy đơn chưa thanh toán?');
          const explanation=note(order.order_status==='approved'?'Cửa hàng sẽ xem xét yêu cầu; đơn chưa bị hủy ngay.':'Đơn sẽ chuyển sang Đã hủy. Nếu giao dịch VNPay đã phát sinh, cửa hàng cần đối soát.');
          const feedbackPopup=note('');feedbackPopup.setAttribute('role','status');
          let input;
          if (order.order_status==='approved') {const label=node('label','','Lý do yêu cầu hủy');input=node('textarea','');input.maxLength=1000;label.append(input);dialog.append(title,explanation,label);}
          else dialog.append(title,explanation);
          const buttons=node('div','');buttons.style.cssText='display:flex;justify-content:flex-end;gap:12px;margin-top:24px';
          const no=node('button','btn btn--secondary','Không');no.type='button';
          const yes=node('button','btn btn--primary','Có');yes.type='button';buttons.append(no,yes);dialog.append(feedbackPopup,buttons);document.body.append(dialog);
          no.addEventListener('click',()=>dialog.close());
          dialog.addEventListener('close',()=>dialog.remove(),{once:true});
          yes.addEventListener('click',async()=>{
            const reason=input?.value.trim();if(input && !reason){feedbackPopup.textContent='Vui lòng nhập lý do.';return;}
            yes.disabled=true;no.disabled=true;toggle.disabled=true;
            try {if(input) await actions.onCancel(order,reason);else await actions.onCancelUnpaid(order);dialog.close();}
            catch {feedbackPopup.textContent='Không thể hủy lúc này. Vui lòng tải lại đơn và thử lại.';yes.disabled=false;no.disabled=false;toggle.disabled=false;}
          });
          dialog.showModal();no.focus();
        });
        area.append(toggle);
      }
      area.append(feedback); fragment.append(area);
    }
    const progress = node('section', 'order-box');
    progress.append(node('h2', '', 'Tiến trình đơn hàng'));
    const current = orderStage(order, shipment);
    const index = stages.findIndex(([key]) => key === current.key);
    if (index >= 0) {
      const steps = node('ol', 'order-progress');
      for (let i = 0; i < stages.length; i++) {
        const step = node('li', i < index ? 'is-done' : '');
        step.append(progressIcon(stages[i][0]), node('span', 'order-progress__label', stages[i][1]));
        if (i === index) step.setAttribute('aria-current', 'step');
        steps.append(step);
      }
      progress.append(steps);
    } else progress.append(note(current.label));
    const reviewAction = node('div', 'order-review-action');
    const reviewable = order.order_status === 'completed' && !order.reviewUnavailable && (order.items || []).length > 0;
    const nextItem = (order.items || []).find(item => !hasReview(item)) || (order.items || [])[0];
    const reviewButton = node('button', 'btn btn--primary order-review-action__button', reviewable && (order.items || []).every(hasReview) ? 'Xem đánh giá' : 'Đánh giá đơn hàng');
    reviewButton.type = 'button'; reviewButton.disabled = !reviewable; reviewButton.dataset.orderReview = '';
    if (reviewable) reviewButton.addEventListener('click', () => onReview(order, nextItem));
    reviewAction.append(note(order.order_status === 'completed' ? 'Đánh giá từng sản phẩm trong đơn hàng.' : 'Bạn có thể đánh giá sau khi đơn hàng được giao thành công.'), reviewButton);
    progress.append(reviewAction);
    fragment.append(progress);
    const productBox = node('section', 'order-box');
    productBox.append(node('h2', '', 'Danh sách sản phẩm'), products(order, true));
    if (order.reviewUnavailable) productBox.append(note('Chưa tải được trạng thái đánh giá. Vui lòng thử lại.'));
    fragment.append(productBox);
    const columns = node('div', 'order-detail-columns');
    const shipping = node('section', 'order-box');
    shipping.append(node('h2', '', 'Thông tin vận chuyển'), labeled('Người nhận:', order.recipient_name),
      labeled('Số điện thoại:', order.recipient_phone),
      labeled('Địa chỉ:', [order.address_detail, order.ward, order.district, order.province].filter(Boolean).join(', ')),
      note(shippingLabel(shipment)));
    if (shippingUnavailable) shipping.append(note('Chưa tải được dữ liệu vận chuyển. Vui lòng thử lại.'));
    if (shipment?.carrier) shipping.append(labeled('Đơn vị vận chuyển:', shipment.carrier));
    if (shipment?.tracking_code) shipping.append(labeled('Mã vận đơn:', shipment.tracking_code));
    if (order.delivery_note) shipping.append(note('Ghi chú giao hàng ' + order.delivery_note));
    if (shipment?.status === 'delivered' && order.order_status !== 'completed') {
      shipping.append(note('Đã giao, trạng thái hoàn thành của đơn đang chờ cập nhật.'));
    }
    const payment = node('section', 'order-box');
    payment.append(node('h2', '', 'Tóm tắt thanh toán'));
    const summary = node('dl', 'order-totals');
    for (const [name, value] of [['Tiền hàng', order.subtotal], ['Giảm giá', order.discount_total], ['Phí vận chuyển', order.shipping_fee], ['Tổng cộng', order.grand_total]]) {
      const row = node('div', '');
      row.append(node('dt', '', name), node('dd', '', moneyLabel(value)));
      summary.append(row);
    }
    payment.append(summary, note(order.payment_method === 'VNPAY' ? 'VNPay Sandbox' : order.payment_method || ''), note(paymentLabel(order)), link('contact.html', 'Liên hệ hỗ trợ', 'account-action'));
    columns.append(shipping, payment);
    fragment.append(columns);
    if (order.cancel_reason) fragment.append(note('Lý do hủy ' + order.cancel_reason));
    if (order.order_status === 'cancelled' && order.payment_status === 'paid') fragment.append(note('Đơn đã hủy sau thanh toán. Cửa hàng sẽ liên hệ xử lý hoàn tiền.'));
    return fragment;
  }
  return { card, detail };
}
