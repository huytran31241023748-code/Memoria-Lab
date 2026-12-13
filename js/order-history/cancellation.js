export function appendCancellation(doc, panel, order, { onCancel, onCancelUnpaid }) {
  function node(tag, text, className = '') {
    const element = doc.createElement(tag);
    element.textContent = text;
    element.className = className;
    return element;
  }

  const request = order.cancel_request;
  if (request?.status === 'pending') {
    panel.append(node('p', 'Yêu cầu hủy đang chờ cửa hàng xử lý. Đơn chưa bị hủy.', 'order-muted'));
    return null;
  }
  if (request?.status === 'rejected') {
    const notice = request.decision_reason ? 'Cửa hàng đã từ chối yêu cầu hủy. ' + request.decision_reason
      : 'Cửa hàng đã từ chối yêu cầu hủy.';
    panel.append(node('p', notice, 'order-muted'));
  }

  const paid = order.order_status === 'approved' && order.payment_status === 'paid';
  const unpaid = order.order_status === 'awaiting_payment' && order.payment_status === 'unpaid';
  if (order.can_request_cancel !== true || (!paid && !unpaid)) return null;
  const submit = paid ? onCancel : onCancelUnpaid;
  if (typeof submit !== 'function') return null;

  const trigger = node('button', paid ? 'Hủy yêu cầu đặt in' : 'Hủy thanh toán', 'account-action');
  trigger.type = 'button';
  panel.append(trigger);
  let activeDialog = null;
  trigger.addEventListener('click', () => {
    if (activeDialog || trigger.disabled) return;
    const dialog = node('dialog', '', 'order-cancel-dialog');
    const title = node('h2', paid ? 'Gửi yêu cầu hủy đặt in?' : 'Bạn muốn hủy đơn chưa thanh toán?');
    title.id = 'order-cancel-title';
    dialog.setAttribute('aria-labelledby', title.id);
    dialog.append(title, node('p', paid ? 'Cửa hàng sẽ xem xét yêu cầu.' : 'Đơn sẽ chuyển sang Đã hủy.', 'order-muted'));
    let input;
    if (paid) {
      const label = node('label', 'Lý do yêu cầu hủy');
      input = node('textarea', '');
      input.maxLength = 1000;
      label.append(input);
      dialog.append(label);
    }
    const feedback = node('p', '', 'order-muted');
    feedback.setAttribute('role', 'status');
    const buttons = node('div', '', 'order-cancel-dialog__buttons');
    const no = node('button', 'Không', 'btn btn--secondary');
    const yes = node('button', 'Có', 'btn btn--primary');
    no.type = yes.type = 'button';
    buttons.append(no, yes);
    dialog.append(feedback, buttons);
    panel.append(dialog);
    activeDialog = dialog;
    let sending = false;
    dialog.addEventListener('cancel', event => {
      if (sending) event.preventDefault();
    });
    no.addEventListener('click', () => { if (!sending) dialog.close(); });
    dialog.addEventListener('close', () => {
      activeDialog = null;
      dialog.remove();
      if (trigger.isConnected && !trigger.disabled) trigger.focus();
    }, { once: true });
    yes.addEventListener('click', async () => {
      if (sending || !dialog.open || !dialog.isConnected) return;
      const reason = input?.value.trim();
      if (paid && !reason) {
        feedback.textContent = 'Vui lòng nhập lý do.';
        input.focus();
        return;
      }
      sending = true;
      yes.disabled = no.disabled = true;
      if (input) input.disabled = true;
      feedback.textContent = 'Đang gửi…';
      try {
        await submit(order, reason);
        if (dialog.isConnected && dialog.open) {
          trigger.disabled = true;
          dialog.close();
        }
      } catch (error) {
        if (!dialog.isConnected || !dialog.open) return;
        sending = false;
        yes.disabled = no.disabled = false;
        if (input) input.disabled = false;
        feedback.textContent = error?.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
          : error?.message || 'Không thể hủy lúc này. Vui lòng thử lại.';
      }
    });
    dialog.showModal();
    no.focus();
  });
  return trigger;
}
