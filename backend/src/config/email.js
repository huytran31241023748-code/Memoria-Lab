// Yến cấu hình tiện ích gửi email GĐ2; không chứa khóa thật, chưa tạo SMTP client.
function readEmailConfig(env = process.env) {
  return { host: env.SMTP_HOST || '', port: env.SMTP_PORT || '', user: env.SMTP_USER || '', password: env.SMTP_PASSWORD || '' };
}
module.exports = { readEmailConfig };
