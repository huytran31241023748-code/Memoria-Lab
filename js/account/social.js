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
async function feedback(result) {
  if (result === 'success' && mode !== 'link') {
    const response = await apiRequest('auth/me', { cache: 'no-store' });
    const destination = loginDestination(response.data.user?.role || response.data.role, sessionStorage.getItem(key), location.href);
    sessionStorage.removeItem(key);
    location.replace(destination);
    return;
  }
  if (result === 'failed') show('Chưa thể xác thực. Bạn có thể thử lại hoặc dùng email và mật khẩu.');
  // Hướng dẫn đăng ký hoặc liên kết khi chưa tìm thấy tài khoản tương ứng.
  if (result === 'UNLINKED') {
    show('Google chưa liên kết với Memoria Lab. Nếu đã có tài khoản, hãy đăng nhập bằng email rồi liên kết Google trong hồ sơ.');
    const link = document.createElement('a');
    const next = safeReturnPath(sessionStorage.getItem(key), location.href);
    link.href = '/register.html' + (next ? '?next=' + encodeURIComponent(next) : '');
    link.textContent = 'Đến trang đăng ký bằng Google';
    status.append(link);
  }
  if (result === 'EMAIL_IN_USE') show('Email đã có tài khoản. Hãy đăng nhập bằng mật khẩu rồi liên kết Google trong hồ sơ.');
  if (!status.hidden) status.scrollIntoView({ block: 'nearest' });
}

// Mở cửa sổ xác thực nếu trình duyệt hỗ trợ kênh liên lạc giữa các cửa sổ.
function openProvider(unlock) {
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
  popup.document.title = 'Memoria Lab | Xác thực Google';
  popup.document.body.textContent = 'Đang kết nối với Google…';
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
    else feedback(data).catch(() => show('Chưa xác nhận được phiên. Vui lòng thử lại.'));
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
  await feedback(result);
  if (result === 'success') return;
  // Chỉ hiển thị nút Google khi đã cấu hình trên máy chủ.
  const { data } = await apiRequest(mode === 'link' ? 'auth/social/linked' : 'auth/social', { cache: 'no-store' });
  // Đọc lại liên kết từ máy chủ trước khi báo gỡ Google thành công.
  if (mode === 'link' && result === 'unlinked' && !data.linked?.includes('google')) {
    const notice = document.querySelector('[data-removal-result]');
    notice.textContent = 'Đã hủy liên kết Google. Lần sau, hãy đăng nhập bằng email và mật khẩu Memoria Lab.';
    notice.hidden = false;
  }
  const linked = data.linked?.includes('google') ?? false;
  // Vẫn hiển thị nút gỡ nếu khách đã liên kết trước khi dịch vụ Google bị tắt.
  if (!linked && !data.providers.includes('google')) return;
  if (result === 'linked' && linked) show('Đã liên kết tài khoản.');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'access-provider google';
  button.textContent = mode === 'link' ? (linked ? 'Hủy liên kết Google' : 'Liên kết Google')
    : mode === 'register' ? 'Đăng ký bằng Google' : 'Đăng nhập bằng Google';
  // Tạm khóa nút để tránh mở nhiều lượt xác thực cùng lúc.
  button.addEventListener('click', async () => {
    // Khi đã liên kết, mở hộp nhập mật khẩu thay cho cửa sổ đăng nhập Google.
    if (mode === 'link' && linked) {
      panel.dispatchEvent(new CustomEvent('memoria:unlink-google'));
      return;
    }
    stopListening?.();
    const unlock = () => { button.disabled = false; };
    button.disabled = true;
    status.hidden = true;
    let popup;
    try {
      // Lưu đích quay lại cho luồng đăng nhập hoặc đăng ký trước khi rời trang.
      if (mode !== 'link') sessionStorage.setItem(key, params.get('next') || '/account.html');
      popup = openProvider(unlock);
      const response = await apiRequest('auth/social/google/start', {
        method: 'POST', body: JSON.stringify({ mode }), signal: AbortSignal.timeout(15000)
      });
      // Chuyển hướng ngay trong thẻ hiện tại nếu trình duyệt chặn cửa sổ mới.
      if (!popup) location.assign(response.data.url);
      else if (!popup.closed) popup.location.replace(response.data.url);
    } catch {
      popup?.close();
      stopListening?.();
      show('Chưa kết nối được với Google. Vui lòng thử lại.');
      unlock();
    }
  });
  panel.querySelector('.access-buttons').append(button);
  if (mode === 'link' && linked) {
    panel.querySelector('p').textContent = 'Bạn đang dùng Google để đăng nhập nhanh vào Memoria Lab.';
  }
  panel.hidden = false;
}
mount().catch(() => {
  if (params.has('social') || mode === 'link') show('Chưa tải được thông tin đăng nhập nhanh. Vui lòng tải lại trang.');
});
