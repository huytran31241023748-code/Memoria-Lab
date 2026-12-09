import { postAuth } from './request.js';

export function submitPasswordReset(body) {
  return postAuth('password-reset', { email: body.email.trim().toLowerCase() });
}

export function completePasswordReset(body) {
  return postAuth('password-reset/complete', {
    token: body.token, password: body.password, confirm_password: body.confirm_password,
  });
}
