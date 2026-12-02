const { notImplemented } = require('../utils/app-error');
// Yến: gửi email dùng chung, không báo đã gửi khi SMTP chưa hoạt động. Chỉ triển khai sau khi có đặc tả và đầu vào liên quan.
async function sendEmail(input) { throw notImplemented('gửi email dùng chung, không báo đã gửi khi SMTP chưa hoạt động'); }
module.exports = { sendEmail };
