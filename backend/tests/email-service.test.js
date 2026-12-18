const { test } = require("node:test");
const assert = require("node:assert/strict");
const { emailConfig } = require("../src/config/email");
const { sendEmail } = require("../src/services/email.service");

// Kiểm tra khóa idempotency của email được giữ ổn định khi gửi lại cùng một sự kiện.
test("Brevo requests use a stable idempotency key for a queued email event", async () => {
  const previous = { ...emailConfig };
  emailConfig.apiKey = "test-key";
  emailConfig.senderEmail = "sender@example.test";
  let request;
   // Giả lập phản hồi thành công từ Brevo, không gửi email thực tế.
  try {
    const fetchImpl = async (_url, options) => {
      request = options;
      return { ok: true, json: async () => ({ messageId: "message-1" }) };
    };
    const message = { to: "recipient@example.test", subject: "Order", text: "Created", eventKey: "order:123:confirmation" };
    // Gửi cùng một sự kiện hai lần và lấy khóa idempotency từ request.
    await sendEmail(message, { fetchImpl });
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
