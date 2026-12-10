
const emailService = require('../src/services/email.service');

async function main() {
  const recipient = process.env.TEST_EMAIL;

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

  console.log('Email request accepted by Brevo.');
  console.log('Message ID:', result.messageId);
}

main().catch((error) => {
  console.error('Email test failed.');
  console.error('Error code:', error.code || 'UNKNOWN_ERROR');
  console.error('Error message:', error.message);

  process.exitCode = 1;
});
