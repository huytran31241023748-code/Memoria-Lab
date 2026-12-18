import { postAuth } from './request.js';

export function submitRegistration(body) {
  return postAuth('register', {
    display_name: body.display_name.trim(), email: body.email.trim().toLowerCase(),
    phone: body.phone.trim() || null, password: body.password,
    confirm_password: body.confirm_password,
    ...(body.otp ? { otp: body.otp.trim() } : {}),
  });
}
