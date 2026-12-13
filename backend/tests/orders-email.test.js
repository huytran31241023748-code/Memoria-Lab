const { test } = require("node:test");
const assert = require("node:assert/strict");
const orderModel = require("../src/models/orders/order.model");
const { emailConfig } = require("../src/config/email");
const { sendOrderConfirmation } = require("../src/services/orders/confirmation-email.service");

test("missing Brevo configuration leaves order email queued without consuming an attempt", async () => {
  const originalConfig = { ...emailConfig };
  const originalClaim = orderModel.claimConfirmation;
  let claimed = false;
  emailConfig.apiKey = undefined;
  emailConfig.senderEmail = undefined;
  orderModel.claimConfirmation = async () => { claimed = true; return null; };
  try {
    const result = await sendOrderConfirmation({ order_code: "ML-TEST" });
    assert.deepEqual(result, { queued: true, sent: false });
    assert.equal(claimed, false);
  } finally {
    Object.assign(emailConfig, originalConfig);
    orderModel.claimConfirmation = originalClaim;
  }
});
