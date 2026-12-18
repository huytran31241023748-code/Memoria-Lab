// Script kiểm tra chức năng gửi email thông qua Brevo Transactional Email API.
const emailService = require('../src/services/email.service');

async function main() {
  // Lấy địa chỉ email nhận thử nghiệm từ biến môi trường.
  const recipient = process.env.TEST_EMAIL;
  // Dừng thực thi nếu chưa cấu hình email nhận.
  if (!recipient) {
    throw new Error('TEST_EMAIL is not configured.');
  }

  const result = await emailService.sendEmail({
    to: recipient,
    subject: '[Memoria Lab] Brevo Email Service Test',
    text: [
      'Xin chào!',
      '',
      'Đây là email thử nghiệm từ Memoria Lab.',
      'Email Service đang sử dụng Brevo Transactional Email API.',
      '',
      'Nếu bạn nhận được email này, việc gửi email thử nghiệm đã hoạt động.',
    ].join('\n'),
  });
  // Hiển thị kết quả và mã định danh yêu cầu gửi email từ Brevo.
  console.log('Email request accepted by Brevo.');
  console.log('Message ID:', result.messageId);
}
// Bắt lỗi gửi email, hiển thị thông tin lỗi và đánh dấu tiến trình thất bại.
main().catch((error) => {
  console.error('Email test failed.');
  console.error('Error code:', error.code || 'UNKNOWN_ERROR');
  console.error('Error message:', error.message);

  process.exitCode = 1;
});
