import { apiRequest } from '../core/api-client.js';
import { loginDestination, safeReturnPath } from './navigation.js';

const panel = document.querySelector('[data-social]');
const mode = panel.dataset.social;
const params = new URLSearchParams(location.search);
const key = 'memoria.social.next';
const marker = 'memoria.social.popup';
let stopListening;
const status = panel.querySelector('[role="status"]');
// Ghi thông báo vào vùng trạng thái của phương thức đăng nhập đang dùng.
function show(message) {
  panel.hidden = false;
  status.hidden = false;
  status.textContent = message;
}

// Sau xác thực, đọc lại phiên từ máy chủ để xác định trang đích theo vai trò.
async function feedback(result, provider) {
  if (result === 'success' && mode !== 'link') {
    const response = await apiRequest('auth/me', { cache: 'no-store' });
    const destination = loginDestination(response.data.user?.role || response.data.role, sessionStorage.getItem(key), location.href);
    sessionStorage.removeItem(key);
    location.replace(destination);
    return;
  }
  if (result === 'failed') show('Chưa thể xác thực. Bạn có thể thử lại hoặc dùng email và mật khẩu.');
  // Hướng dẫn đăng ký hoặc liên kết theo nhà cung cấp khi chưa tìm thấy tài khoản tương ứng.
  if (result === 'UNLINKED') {
    const google = provider === 'google';
    show(google
      ? 'Google chưa liên kết với Memoria Lab. Nếu đã có tài khoản, hãy đăng nhập bằng email rồi liên kết Google trong hồ sơ.'
      : 'Facebook chưa liên kết với Memoria Lab. Hãy đăng nhập hoặc đăng ký bằng email, rồi liên kết Facebook trong hồ sơ.');
    const link = document.createElement('a');
    const next = safeReturnPath(sessionStorage.getItem(key), location.href);
    link.href = '/register.html' + (next ? '?next=' + encodeURIComponent(next) : '');
    link.textContent = google ? 'Đến trang đăng ký bằng Google' : 'Đăng ký bằng email';
    status.append(link);
  }
  if (result === 'EMAIL_IN_USE') show('Email đã có tài khoản. Hãy đăng nhập bằng mật khẩu rồi liên kết Google trong hồ sơ.');
  if (!status.hidden) status.scrollIntoView({ block: 'nearest' });
}

// Mở cửa sổ xác thực nếu trình duyệt hỗ trợ kênh liên lạc giữa các cửa sổ.
function openProvider(provider, unlock) {
  if (!window.BroadcastChannel || !crypto.randomUUID || !matchMedia('(min-width: 761px) and (pointer: fine)').matches) return null;
  const width = Math.min(680, innerWidth - 40);
  const height = Math.min(850, innerHeight - 60);
  const left = Math.round(screenX + (outerWidth - width) / 2);
  const top = Math.round(screenY + (outerHeight - height) / 2);
  const popup = window.open('about:blank', '_blank', `popup,width=${width},height=${height},left=${left},top=${top}`);
  if (!popup) return null;
  const id = crypto.randomUUID();
  popup.opener = null;
  // Ghi mã kênh vào cửa sổ con để kết quả quay về đúng lượt xác thực.
  popup.sessionStorage.setItem(marker, id);
  popup.document.title = 'Memoria Lab';
  popup.document.body.textContent = 'Đang kết nối với ' + (provider === 'google' ? 'Google' : 'Facebook') + '…';
  const channel = new BroadcastChannel(id);
  // Theo dõi việc đóng cửa sổ để mở lại các nút nếu khách dừng giữa chừng.
  const watch = setInterval(() => {
    if (popup.closed) { clearInterval(watch); unlock(); }
  }, 500);
  const timeout = setTimeout(() => stopListening(), 305000);
  // Hủy bộ đếm và đóng kênh khi nhận kết quả hoặc hết thời gian chờ.
  stopListening = () => {
    clearTimeout(timeout);
    clearInterval(watch);
    channel.close();
    unlock();
  };
  // Phân biệt kết quả liên kết hồ sơ với kết quả đăng nhập.
  channel.onmessage = ({ data }) => {
    stopListening();
    if (data === 'linked') location.replace('/account.html?social=linked#profile');
    else feedback(data, provider).catch(() => show('Chưa xác nhận được phiên. Vui lòng thử lại.'));
  };
  return popup;
}

// Khởi tạo các lựa chọn trên trang chính hoặc trả kết quả từ cửa sổ con.
async function mount() {
  const result = params.get('social');
  const id = sessionStorage.getItem(marker);
  if (id && result && window.BroadcastChannel) {
    sessionStorage.removeItem(marker);
    const channel = new BroadcastChannel(id);
    channel.postMessage(result);
    channel.close();
    window.close();
    return;
  }
  await feedback(result, sessionStorage.getItem('memoria.social.provider'));
  if (result === 'success') return;
  // Đọc danh sách phương thức đã cấu hình và trạng thái liên kết khi đang ở hồ sơ.
  const { data } = await apiRequest(mode === 'link' ? 'auth/social/linked' : 'auth/social', { cache: 'no-store' });
  if (result === 'linked' && data.linked?.length) show('Đã liên kết tài khoản.');
  for (const provider of data.providers) {
    // Chỉ đưa Google vào danh sách lựa chọn khi tạo tài khoản mới.
    if (mode === 'register' && provider !== 'google') continue;
    const linked = data.linked?.includes(provider);
    const name = provider === 'google' ? 'Google' : 'Facebook';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'access-provider ' + provider;
    button.disabled = Boolean(linked);
    const prefix = mode === 'link' ? (linked ? 'Đã liên kết ' : 'Liên kết ')
      : mode === 'register' ? 'Đăng ký bằng ' : 'Đăng nhập bằng ';
    button.textContent = prefix + name;
    // Tạm khóa các nút để tránh mở nhiều lượt đăng nhập cùng lúc.
    button.addEventListener('click', async () => {
      stopListening?.();
      const buttons = panel.querySelectorAll('button:enabled');
      const unlock = () => buttons.forEach(item => { item.disabled = false; });
      buttons.forEach(item => { item.disabled = true; });
      status.hidden = true;
      let popup;
      try {
        sessionStorage.setItem('memoria.social.provider', provider);
        // Lưu đích quay lại cho luồng đăng nhập hoặc đăng ký trước khi rời trang.
        if (mode !== 'link') sessionStorage.setItem(key, params.get('next') || '/account.html');
        popup = openProvider(provider, unlock);
        const response = await apiRequest('auth/social/' + provider + '/start', {
          method: 'POST', body: JSON.stringify({ mode }), signal: AbortSignal.timeout(15000)
        });
        // Chuyển hướng ngay trong thẻ hiện tại nếu trình duyệt chặn cửa sổ mới.
        if (!popup) location.assign(response.data.url);
        else if (!popup.closed) popup.location.replace(response.data.url);
      } catch {
        popup?.close();
        stopListening?.();
        show('Chưa kết nối được với ' + name + '. Vui lòng thử lại.');
        unlock();
      }
    });
    panel.querySelector('.access-buttons').append(button);
    panel.hidden = false;
  }
}
mount().catch(() => {
  if (params.has('social') || mode === 'link') show('Chưa tải được thông tin đăng nhập nhanh. Vui lòng tải lại trang.');
});
