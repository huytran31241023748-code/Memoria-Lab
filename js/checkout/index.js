// Điểm nối các phần, không dồn xử lý công cụ/màn hình vào đây.
export { selectCheckoutAddress } from "./address.js";
export { renderCheckoutSummary, computeTotals } from "./summary.js";
export { applyCheckoutVoucher } from "./voucher.js";
export { quoteCheckoutShipping, shippingFeeFor } from "./shipping.js";
export { selectCheckoutPayment } from "./payment.js";
export { submitCheckout } from "./submit.js";
export { mountCheckout } from "./page.js";
export { mountOrderResult } from "./result.js";
