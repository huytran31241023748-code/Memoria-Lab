const social = require('../../services/auth/social.service');
const store = require('../../models/auth/identity.model');
const { readSessionCookieConfig, readSessionCookie, setSessionCookie } = require('../../utils/auth/session-cookie');

const options = () => ['google', 'facebook'].filter(name => social.provider(name));
function status(req, res) {
  res.json({ success: true, data: { providers: options(), otp: process.env.REGISTRATION_OTP === 'true' } });
}
async function linked(req, res) {
  const providers = options();
  res.json({ success: true, data: { providers, linked: providers.length ? await store.providers(req.user.id) : [] } });
}
function begin(req, res) {
  const config = readSessionCookieConfig();
  const flow = social.start(req.params.provider, req.body?.mode, config.origin, readSessionCookie(req, config));
  res.cookie(config.name + '_flow', flow.cookie, { ...config.options, maxAge: 300000 });
  res.json({ success: true, data: { url: flow.url } });
}
async function callback(req, res) {
  const config = readSessionCookieConfig();
  const key = config.name + '_flow';
  const cookies = (req.headers.cookie || '').split(';').map(c => c.trim()).filter(c => c.startsWith(key + '='));
  const flow = cookies.length === 1 ? cookies[0].slice(key.length + 1) : '';
  res.clearCookie(key, config.options);
  res.set('Referrer-Policy', 'no-referrer');
  try {
    const old = readSessionCookie(req, config);
    const result = await social.exchange(req.params.provider, config.origin, flow, req.query, old);
    const session = await social.complete(result, old);
    if (session) setSessionCookie(res, config, session);
    return res.redirect(303, session ? '/login.html?social=success' : '/account.html?social=linked#profile');
  } catch (error) {
    const reason = ['EMAIL_IN_USE','UNLINKED'].includes(error.code) ? error.code : 'failed';
    return res.redirect(303, flow.startsWith('link.') ? '/account.html?social=failed#profile' : '/login.html?social=' + reason);
  }
}
module.exports = { status, linked, begin, callback };
