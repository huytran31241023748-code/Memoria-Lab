
const { createHash } = require('node:crypto');
const {
  emailConfig,
  validateEmailConfig,
} = require('../config/email');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const EMAIL_TIMEOUT_MS = 15000;

// Tạo khóa ổn định theo sự kiện để Brevo nhận biết các lần gửi lại cùng một thư.
function providerIdempotencyKey(eventKey) {
  if (typeof eventKey !== 'string' || !eventKey.trim()) return undefined;
  const bytes = createHash('sha256').update(eventKey).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Kiểm tra người nhận, tiêu đề và nội dung văn bản trước khi gọi dịch vụ gửi thư.
function validateSendEmailInput({ to, subject, text }) {
  if (typeof to !== 'string' || !to.trim()) {
    const error = new Error('Email recipient is required.');
    error.code = 'EMAIL_INVALID_RECIPIENT';
    throw error;
  }

  if (typeof subject !== 'string' || !subject.trim()) {
    const error = new Error('Email subject is required.');
    error.code = 'EMAIL_INVALID_SUBJECT';
    throw error;
  }

  if (typeof text !== 'string' || !text.trim()) {
    const error = new Error('Email text content is required.');
    error.code = 'EMAIL_INVALID_CONTENT';
    throw error;
  }

   // Kiểm tra định dạng địa chỉ email người nhận.
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(to.trim())) {
    const error = new Error('Email recipient format is invalid.');
    error.code = 'EMAIL_INVALID_RECIPIENT';
    throw error;
  }
}

// Kiểm tra cấu hình và chuẩn bị yêu cầu gửi thư bằng tài khoản Brevo của hệ thống.
async function sendEmail({ to, subject, text, html, eventKey }, { fetchImpl = fetch } = {}) {
  validateSendEmailInput({ to, subject, text });
  validateEmailConfig();

  let response;

  try {
    const idempotencyKey = providerIdempotencyKey(eventKey);
    const body = {
      sender: {
        email: emailConfig.senderEmail,
        name: emailConfig.senderName,
      },
      to: [{ email: to.trim() }],
      subject: subject.trim(),
      textContent: text,
    };
    // Bổ sung nội dung HTML và khóa chống gửi trùng khi bên gọi có cung cấp.
    if (typeof html === 'string' && html.trim()) body.htmlContent = html;
    if (idempotencyKey) body.headers = { IdempotencyKey: idempotencyKey };
    // Gửi yêu cầu đến Brevo với thời gian chờ tối đa 15 giây.
    response = await fetchImpl(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': emailConfig.apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
  } catch (cause) {
    const error = new Error('Unable to connect to Brevo Email API.');
    error.code = 'EMAIL_SERVICE_UNAVAILABLE';
    error.cause = cause;
    throw error;
  }

  // Đọc dữ liệu phản hồi từ Brevo.
  let responseBody;

  try {
    responseBody = await response.json();
  } catch {
    responseBody = {};
  }

  // Phân biệt phản hồi bị Brevo từ chối với lỗi kết nối khi gửi yêu cầu.
  if (!response.ok) {
    const error = new Error(
      `Brevo Email API request failed with status ${response.status}.`
    );

    error.code = 'EMAIL_PROVIDER_ERROR';
    error.status = response.status;

    throw error;
  }

  // Yêu cầu mã thư để xác nhận Brevo đã tiếp nhận yêu cầu gửi.
  if (!responseBody.messageId) {
    const error = new Error(
      'Brevo accepted the request but did not return a messageId.'
    );

    error.code = 'EMAIL_PROVIDER_INVALID_RESPONSE';

    throw error;
  }

  return {
    accepted: true,
    messageId: responseBody.messageId,
  };
}

module.exports = {
  sendEmail,
  providerIdempotencyKey,
};
