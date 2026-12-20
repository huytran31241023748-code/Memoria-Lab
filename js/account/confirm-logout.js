// Chờ người dùng lựa chọn trước khi trang gọi API đăng xuất.
export function confirmLogout(document) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'logout-confirm-title');
    dialog.style.cssText = 'border:1px solid #e8cbd2;border-radius:12px;padding:24px;max-width:calc(100% - 32px);color:#35292c;box-shadow:0 12px 40px #0003';
    const title = document.createElement('h2');
    title.id = 'logout-confirm-title';
    title.textContent = 'Bạn muốn đăng xuất?';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;justify-content:flex-end;gap:12px;margin-top:24px';
    const no = document.createElement('button');
    no.type = 'button'; no.textContent = 'Không'; no.className = 'btn btn--secondary';
    const yes = document.createElement('button');
    yes.type = 'button'; yes.textContent = 'Có'; yes.className = 'btn btn--primary';
    actions.append(no, yes); dialog.append(title, actions); document.body.append(dialog);
    let confirmed = false;
    // Chỉ nút đồng ý mới đặt kết quả xác nhận. Đóng bằng phím Escape giữ nguyên phiên.
    no.addEventListener('click', () => dialog.close());
    yes.addEventListener('click', () => { confirmed = true; dialog.close(); });
    // Gỡ hộp thoại rồi trả kết quả cho nơi gọi.
    dialog.addEventListener('close', () => { dialog.remove(); resolve(confirmed); }, { once: true });
    dialog.showModal();
    no.focus();
  });
}
