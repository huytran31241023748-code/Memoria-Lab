const { test } = require("node:test");
const assert = require("node:assert/strict");
const orderModel = require("../src/models/orders/order.model");
const { emailConfig } = require("../src/config/email");
const { sendOrderConfirmation } = require("../src/services/orders/confirmation-email.service");

// Kiểm tra email xác nhận đơn hàng vẫn ở hàng đợi khi chưa cấu hình Brevo.
test("missing Brevo configuration leaves order email queued without consuming an attempt", async () => {
    // Lưu cấu hình email và hàm claim ban đầu để khôi phục sau kiểm thử.
  const originalConfig = { ...emailConfig };
  const originalClaim = orderModel.claimConfirmation;
  let claimed = false;
  // Giả lập trường hợp thiếu thông tin xác thực và địa chỉ gửi email.
  emailConfig.apiKey = undefined;
  emailConfig.senderEmail = undefined;
  // Theo dõi việc claim email để xác nhận chưa phát sinh lần gửi.
  orderModel.claimConfirmation = async () => { claimed = true; return null; };
  try {
    const result = await sendOrderConfirmation({ order_code: "ML-TEST" });
     // Xác nhận email vẫn được giữ trong hàng đợi và chưa bị claim xử lý.
    assert.deepEqual(result, { queued: true, sent: false });
    assert.equal(claimed, false);
  } finally {
    // Khôi phục cấu hình và hàm model ban đầu.
    Object.assign(emailConfig, originalConfig);
    orderModel.claimConfirmation = originalClaim;
  }
});
