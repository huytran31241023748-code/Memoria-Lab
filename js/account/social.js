import { apiRequest } from '../core/api-client.js';
import { loginDestination, safeReturnPath } from './navigation.js';

const panel = document.querySelector('[data-social]');
const mode = panel.dataset.social;
const params = new URLSearchParams(location.search);
const key = 'memoria.social.next';
const marker = 'memoria.social.popup';
let stopListening;
const status = panel.querySelector('[role="status"]');
function show(message) {
  panel.hidden = false;
  status.hidden = false;
  status.textContent = message;
}

async function feedback(result, provider) {
  if (result === 'success' && mode !== 'link') {
    const response = await apiRequest('auth/me', { cache: 'no-store' });
    const destination = loginDestination(response.data.user?.role || response.data.role, sessionStorage.getItem(key), location.href);
    sessionStorage.removeItem(key);
    location.replace(destination);
    return;
  }
  if (result === 'failed') show('Chưa thể xác thực. Bạn có thể thử lại hoặc dùng email và mật khẩu.');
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
  popup.sessionStorage.setItem(marker, id);
  popup.document.title = 'Memoria Lab';
  popup.document.body.textContent = 'Đang kết nối với ' + (provider === 'google' ? 'Google' : 'Facebook') + '…';
  const channel = new BroadcastChannel(id);
  const watch = setInterval(() => {
    if (popup.closed) { clearInterval(watch); unlock(); }
  }, 500);
  const timeout = setTimeout(() => stopListening(), 305000);
  stopListening = () => {
    clearTimeout(timeout);
    clearInterval(watch);
    channel.close();
    unlock();
  };
  channel.onmessage = ({ data }) => {
    stopListening();
    if (data === 'linked') location.replace('/account.html?social=linked#profile');
    else feedback(data, provider).catch(() => show('Chưa xác nhận được phiên. Vui lòng thử lại.'));
  };
  return popup;
}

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
  const { data } = await apiRequest(mode === 'link' ? 'auth/social/linked' : 'auth/social', { cache: 'no-store' });
  if (result === 'linked' && data.linked?.length) show('Đã liên kết tài khoản.');
  for (const provider of data.providers) {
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
    button.addEventListener('click', async () => {
      stopListening?.();
      const buttons = panel.querySelectorAll('button:enabled');
      const unlock = () => buttons.forEach(item => { item.disabled = false; });
      buttons.forEach(item => { item.disabled = true; });
      status.hidden = true;
      let popup;
      try {
        sessionStorage.setItem('memoria.social.provider', provider);
        if (mode !== 'link') sessionStorage.setItem(key, params.get('next') || '/account.html');
        popup = openProvider(provider, unlock);
        const response = await apiRequest('auth/social/' + provider + '/start', {
          method: 'POST', body: JSON.stringify({ mode }), signal: AbortSignal.timeout(15000)
        });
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
