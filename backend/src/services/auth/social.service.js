const { randomBytes, createHash, createHmac } = require('node:crypto');
const { AppError } = require('../../utils/app-error');
const { hashPassword } = require('../../utils/auth/password');
const rules = require('../../validators/auth/input-rules');
const accounts = require('../../models/auth/account.model');
const store = require('../../models/auth/identity.model');
const transactions = require('../../models/auth/transaction');
const sessions = require('./session-manager');

// Chỉ trả cấu hình khi có đủ thông tin của nhà cung cấp được yêu cầu.
function provider(name) {
  const env = process.env;
  if (name === 'google' && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    return { id: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET,
      authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
      token: 'https://oauth2.googleapis.com/token',
      profile: 'https://openidconnect.googleapis.com/v1/userinfo' };
  }
  // Kiểm tra phiên bản Graph API trước khi ghép đường dẫn Facebook.
  const version = env.FACEBOOK_GRAPH_VERSION;
  if (name === 'facebook' && env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET && /^v\d+\.\d+$/.test(version)) {
    return { id: env.FACEBOOK_APP_ID, secret: env.FACEBOOK_APP_SECRET,
      authorize: 'https://www.facebook.com/' + version + '/dialog/oauth',
      token: 'https://graph.facebook.com/' + version + '/oauth/access_token',
      profile: 'https://graph.facebook.com/' + version + '/me?fields=id' };
  }
  return null;
}

// Xác định thao tác được phép. Chỉ Google hỗ trợ tạo tài khoản mới qua luồng này.
function start(name, mode, origin, session) {
  const config = provider(name);
  if (!config || !['login','link','register'].includes(mode) || (mode === 'register' && name !== 'google')) {
    throw new AppError(400, 'PROVIDER_UNAVAILABLE', 'Phương thức chưa khả dụng.');
  }
  // Tạo giá trị ngẫu nhiên riêng cho mỗi lượt để đối chiếu khi trình duyệt quay về.
  const verifier = randomBytes(32).toString('base64url');
  const state = sign(name, mode, verifier, session);
  const url = new URL(config.authorize);
  url.search = new URLSearchParams({ client_id: config.id, redirect_uri: callback(origin, name),
    response_type: 'code', state, scope: name === 'google' ? 'openid email profile' : 'public_profile' });
  // Google dùng PKCE với SHA-256 và hiển thị bước chọn tài khoản.
  if (name === 'google') {
    url.searchParams.set('code_challenge', createHash('sha256').update(verifier).digest('base64url'));
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('prompt', 'select_account');
  }
  return { url: url.href, cookie: mode + '.' + verifier };
}

// Gắn tham số state với nhà cung cấp, thao tác và phiên khởi tạo để tránh dùng nhầm kết quả.
function sign(name, mode, verifier, session) {
  return createHmac('sha256', verifier).update(JSON.stringify([name, mode, session])).digest('base64url');
}
const callback = (origin, name) => origin + '/api/auth/social/' + name + '/callback';

// Giới hạn thời gian chờ và từ chối chuyển hướng khi gọi API nhà cung cấp.
async function readJson(url, options) {
  const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('PROVIDER_FAILED');
  return response.json();
}

// Kiểm tra cookie tạm, trạng thái và mã ủy quyền trước khi trao đổi dữ liệu với nhà cung cấp.
async function exchange(name, origin, cookie, query, session) {
  const config = provider(name);
  const [mode, verifier] = cookie.split('.');
  if (!config || !/^(login|register|link)\.[\w-]{43}$/.test(cookie)
    || query.state !== sign(name, mode, verifier, session)
    || typeof query.code !== 'string' || !query.code || query.error) throw new Error('INVALID_CALLBACK');
  // Đổi mã ủy quyền lấy mã truy cập. Google yêu cầu thêm giá trị đối chiếu PKCE.
  const body = new URLSearchParams({ code: query.code, redirect_uri: callback(origin, name),
    grant_type: 'authorization_code', client_id: config.id, client_secret: config.secret });
  if (name === 'google') body.set('code_verifier', verifier);
  const token = await readJson(config.token, { method: 'POST', body });
  if (!token.access_token) throw new Error('TOKEN_MISSING');
  // Đọc mã định danh ổn định từ hồ sơ Google hoặc Facebook để tra liên kết.
  const profile = await readJson(config.profile, { headers: { Authorization: 'Bearer ' + token.access_token } });
  const subject = name === 'google' ? profile.sub : profile.id;
  if (typeof subject !== 'string' || !/^[0-9]{1,128}$/.test(subject)) throw new Error('INVALID_IDENTITY');
  return { name, mode, subject, profile };
}

// Xác định chủ phiên hiện tại nếu khách đang thêm phương thức đăng nhập.
async function complete({ name, mode, subject, profile }, previous) {
  const owner = mode === 'link' && previous ? await sessions.resolve(previous) : null;
  const denied = () => new AppError(403, 'SOCIAL_DENIED', 'Chưa thể đăng nhập.');
  return transactions.authTransaction(async tx => {
    const existing = await store.identity(name, subject, tx);
    // Chỉ liên kết cho khách đã đăng nhập và từ chối chuyển liên kết của tài khoản khác.
    if (mode === 'link') {
      if (owner?.user.role !== 'customer' || (existing && existing.user_id !== owner.user.id)) throw denied();
      if (!existing) await store.link(name, subject, owner.user.id, tx);
      return null;
    }
    let account;
    // Với danh tính đã liên kết, đối chiếu lại mã người dùng trước khi cấp phiên.
    if (existing) {
      account = await accounts.findAccountByEmail(existing, tx);
      if (account?.user_id !== existing.user_id) throw denied();
    } else {
      // Nếu chưa liên kết, khách phải chủ động chọn đăng ký bằng Google.
      if (mode !== 'register' || name !== 'google') {
        throw new AppError(409, 'UNLINKED', 'Tài khoản chưa liên kết.');
      }
      // Kiểm tra email được Google xác minh và ngăn tự động ghép với tài khoản trùng email.
      const email = rules.normalizeEmail(profile.email);
      if (profile.email_verified !== true || (!email.endsWith('@gmail.com') && !profile.hd)) throw denied();
      if (await accounts.findAccountByEmail({ email }, tx)) throw new AppError(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
      // Tạo hồ sơ với mật khẩu ngẫu nhiên đã băm rồi lưu liên kết Google trong cùng giao dịch.
      await accounts.insertAccount({ email, display_name: rules.displayName(profile.name || email.split('@')[0]),
        phone: null, password_hash: await hashPassword(randomBytes(32).toString('hex')) }, tx);
      account = await accounts.findAccountByEmail({ email }, tx);
      await store.link(name, subject, account.user_id, tx);
    }
    // Chỉ cấp phiên cho tài khoản khách đang hoạt động và thu hồi phiên trước đó nếu có.
    if (account.role !== 'customer' || account.status !== 'active') throw denied();
    const issued = await sessions.issueForVerifiedAccount(account, { transaction: tx });
    if (previous) await sessions.revoke(previous, tx);
    return issued;
  });
}
module.exports = { provider, start, exchange, complete };
