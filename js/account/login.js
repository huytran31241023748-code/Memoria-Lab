import { postAuth } from './request.js';

export function submitLogin(body) {
  return postAuth('login', { email: body.email.trim().toLowerCase(), password: body.password });
}
