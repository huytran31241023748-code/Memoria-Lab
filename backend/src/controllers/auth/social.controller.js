const social = require('../../services/auth/social.service');
const store = require('../../models/auth/identity.model');
const { readSessionCookieConfig, readSessionCookie, setSessionCookie } = require('../../utils/auth/session-cookie');

// Chỉ công bố tên các phương thức đã cấu hình và trạng thái bật xác minh email.
const options = () => social.googleConfig() ? ['google'] : [];
function status(req, res) {
  res.json({ success: true, data: { providers: options(), otp: process.env.REGISTRATION_OTP === 'true' } });
}
// Đọc các liên kết của chủ phiên để giao diện đánh dấu phương thức đã kết nối.
async function linked(req, res) {
  const providers = options();
  // Vẫn cho phép gỡ liên kết cũ khi cấu hình đăng nhập Google tạm thời bị tắt.
  const savedProviders = await store.providers(req.user.id);
  const linked = savedProviders.filter(name => name === 'google');
  res.json({ success: true, data: { providers, linked } });
}
// Lưu thông tin đối chiếu trong cookie tạm trước khi chuyển sang trang xác thực.
function begin(req, res) {
  const config = readSessionCookieConfig();
  const flow = social.start(req.body?.mode, config.origin, readSessionCookie(req, config));
  res.cookie(config.name + '_flow', flow.cookie, { ...config.options, maxAge: 300000 });
  res.json({ success: true, data: { url: flow.url } });
}
// Tiếp nhận kết quả khi nhà cung cấp chuyển trình duyệt về Memoria Lab.
async function callback(req, res) {
  const config = readSessionCookieConfig();
  const key = config.name + '_flow';
  // Chỉ dùng một cookie xác thực duy nhất và yêu cầu trình duyệt xóa nó sau lần quay về này.
  const cookies = (req.headers.cookie || '').split(';').map(c => c.trim()).filter(c => c.startsWith(key + '='));
  const flow = cookies.length === 1 ? cookies[0].slice(key.length + 1) : '';
  res.clearCookie(key, config.options);
  res.set('Referrer-Policy', 'no-referrer');
  try {
    // Đối chiếu phiên trước đó rồi mới xử lý đăng nhập, đăng ký hoặc liên kết.
    const old = readSessionCookie(req, config);
    const result = await social.exchange(config.origin, flow, req.query, old);
    const session = await social.complete(result, old);
    if (session) setSessionCookie(res, config, session);
    return res.redirect(303, session ? '/login.html?social=success' : '/account.html?social=linked#profile');
  } catch (error) {
    // Chỉ chuyển các mã lỗi đã chọn về giao diện để tránh lộ chi tiết từ nhà cung cấp.
    const reason = ['EMAIL_IN_USE','UNLINKED'].includes(error.code) ? error.code : 'failed';
    return res.redirect(303, flow.startsWith('link.') ? '/account.html?social=failed#profile' : '/login.html?social=' + reason);
  }
}
module.exports = { status, linked, begin, callback };
