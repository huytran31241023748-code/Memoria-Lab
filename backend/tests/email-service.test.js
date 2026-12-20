const { test } = require("node:test");
const assert = require("node:assert/strict");
const { emailConfig } = require("../src/config/email");
const { sendEmail } = require("../src/services/email.service");

// Mô phỏng hai lần gửi cùng sự kiện để đối chiếu khóa chống gửi trùng của Brevo.
test("Brevo requests use a stable idempotency key for a queued email event", async () => {
  const previous = { ...emailConfig };
  emailConfig.apiKey = "test-key";
  emailConfig.senderEmail = "sender@example.test";
  let request;
   // Giả lập phản hồi thành công từ Brevo, không gửi email thực tế.
  try {
    // Chặn yêu cầu ngay tại hàm gửi để xem nội dung mà không liên hệ dịch vụ thật.
    const fetchImpl = async (_url, options) => {
      request = options;
      return { ok: true, json: async () => ({ messageId: "message-1" }) };
    };
    const message = { to: "recipient@example.test", subject: "Order", text: "Created", eventKey: "order:123:confirmation" };
    // Gửi cùng một sự kiện hai lần và lấy khóa idempotency từ request.
    await sendEmail(message, { fetchImpl });
    assert.equal(JSON.parse(request.body).htmlContent, undefined);
    const firstKey = JSON.parse(request.body).headers.IdempotencyKey;
    await sendEmail(message, { fetchImpl });
    const secondKey = JSON.parse(request.body).headers.IdempotencyKey;
    
    // Xác nhận khóa đúng định dạng UUID phiên bản 4 và không thay đổi giữa hai lần gửi.
    assert.match(firstKey, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    assert.equal(firstKey, secondKey);
  } finally {
    // Khôi phục cấu hình email ban đầu sau khi kiểm thử kết thúc.
    Object.assign(emailConfig, previous);
  }
});

// Dùng mã bắt đầu bằng số 0 để phát hiện lỗi chuyển mã sang kiểu số.
test('Brevo gửi cùng mã OTP ở HTML và văn bản, giữ số 0 đầu', async () => {
  const { registrationMessage } = require('../src/services/auth/registration-code');
  const previous = { ...emailConfig };
  Object.assign(emailConfig, { apiKey: 'test-key', senderEmail: 'sender@example.test' });
  try {
    let body;
    await sendEmail({ to: 'qa@example.test', ...registrationMessage('012345') }, {
      fetchImpl: async (_, options) => {
        body = JSON.parse(options.body);
        return Response.json({ messageId: 'mock' });
      },
    });
    // Đối chiếu mã và thời hạn trong cả hai phiên bản thư, đồng thời giữ mã ngoài tiêu đề.
    for (const content of [body.htmlContent, body.textContent]) {
      assert.match(content, /012345/);
      assert.match(content, /5 phút/);
    }
    assert.doesNotMatch(body.subject, /012345/);
    assert.throws(() => registrationMessage('<html>'));
  } finally {
    Object.assign(emailConfig, previous);
  }
});
