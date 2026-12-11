const orderModel = require("../../models/orders/order.model");
const orderQuery = require("./query.service");
const { sendOrderConfirmation } = require("./confirmation-email.service");

let running;
let timer;

async function drainOrderConfirmations() {
  if (running) return running;
  running = (async () => {
    const pending = await orderModel.listPendingConfirmations();
    for (const item of pending) {
      try {
        const order = await orderQuery.buildOrderView(item.order_id);
        if (order) await sendOrderConfirmation(order);
      } catch {
        console.error("ORDER_CONFIRMATION_RETRY_FAILED");
      }
    }
  })().finally(() => { running = undefined; });
  return running;
}

function startOrderEmailDispatch() {
  if (timer || !process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) return () => {};
  const wake = () => drainOrderConfirmations().catch(() => console.error("ORDER_CONFIRMATION_QUEUE_UNAVAILABLE"));
  wake();
  timer = setInterval(wake, 30000);
  timer.unref();
  return () => { clearInterval(timer); timer = undefined; };
}

module.exports = { drainOrderConfirmations, startOrderEmailDispatch };
