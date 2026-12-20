// Chuẩn hóa số liệu SQL thành hợp đồng Dashboard, từ chối nguồn sai thay vì hiển thị số 0 giả.
const model = require("../../models/admin/metrics.model");
const validator = require("../../validators/admin/dashboard.validator");
const { AppError } = require("../../utils/app-error");

const ORDER_STATUS_LABELS = Object.freeze({
  awaiting_payment: "Chờ thanh toán",
  pending_review: "Chờ duyệt (trạng thái cũ)",
  needs_revision: "Cần chỉnh sửa (trạng thái cũ)",
  approved: "Chờ sản xuất",
  in_production: "Đang sản xuất",
  handed_over: "Đã bàn giao",
  completed: "Hoàn thành",
});

const ACTION_DEFINITIONS = Object.freeze([
  {
    key: "failedPrintFiles",
    label: "Dòng đơn có thành phẩm lỗi",
    href: "#print",
  },
  {
    key: "paidOrdersMissingReadyFiles",
    label: "Đơn đã thanh toán thiếu file sẵn sàng",
    href: "#print",
  },
  {
    key: "paymentsNeedingReconciliation",
    label: "Thanh toán cần đối soát",
    href: "#payments",
  },
  {
    key: "newContactRequests",
    label: "Yêu cầu liên hệ mới",
    href: "#contacts",
  },
]);

function safeCount(value, field) {
  const validNumber = typeof value === "number" && Number.isSafeInteger(value);
  const validString = typeof value === "string" && /^\d+$/.test(value);
  if (!validNumber && !validString) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", `Dữ liệu Dashboard không hợp lệ: ${field}.`);
  }
  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", `Dữ liệu Dashboard không hợp lệ: ${field}.`);
  }
  return count;
}

function moneyString(value, field) {
  const amount = String(value ?? "");
  if (!/^\d+$/.test(amount)) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", `Dữ liệu Dashboard không hợp lệ: ${field}.`);
  }
  return amount;
}

function productName(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", `Dữ liệu Dashboard không hợp lệ: ${field}.`);
  }
  return value;
}

function productImagePath(value, field) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string" || !/^images\/products\/[A-Za-z0-9._/-]+$/.test(value)
    || value.split("/").includes("..")) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", `Dữ liệu Dashboard không hợp lệ: ${field}.`);
  }
  return value;
}

// AOV = tổng doanh thu / số đơn thanh toán, làm tròn đến đồng bằng BigInt để tránh sai số số thực.
function averageOrderValue(grossVnd, paidOrderCount) {
  if (paidOrderCount === 0) {
    if (BigInt(grossVnd) !== 0n) {
      throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Doanh thu không khớp số đơn thanh toán.");
    }
    return "0";
  }
  const divisor = BigInt(paidOrderCount);
  return ((BigInt(grossVnd) + divisor / 2n) / divisor).toString();
}

function dailyRow(row) {
  const revenueVnd = moneyString(row.revenue_vnd, "daily.revenue");
  const paidOrderCount = safeCount(row.paid_order_count, "daily.paidOrderCount");
  const average = averageOrderValue(revenueVnd, paidOrderCount);
  return {
    date: row.local_date,
    revenueVnd,
    orderCount: safeCount(row.order_count, "daily.orderCount"),
    paidOrderCount,
    averageOrderValueVnd: paidOrderCount > 0 ? average : null,
    newCustomers: safeCount(row.new_customers, "daily.newCustomers"),
    soldProductsQuantity: safeCount(row.sold_products_quantity, "daily.soldProductsQuantity"),
    unpaidOrders: safeCount(row.unpaid_orders, "daily.unpaidOrders"),
  };
}

function orderStatusRows(rows) {
  if (!Array.isArray(rows)) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Dữ liệu trạng thái đơn không hợp lệ.");
  }
  return rows.map((row) => {
    const label = row && ORDER_STATUS_LABELS[row.order_status];
    if (!label) {
      throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Dữ liệu Dashboard có trạng thái đơn chưa hỗ trợ.");
    }
    return {
      status: row.order_status,
      label,
      count: safeCount(row.order_count, "orderStatuses.count"),
    };
  });
}

// Nguồn chưa khả dụng phải có count=null; chỉ nguồn đã được theo dõi mới được trả số 0.
function actionRows(rows) {
  if (!Array.isArray(rows) || rows.length !== ACTION_DEFINITIONS.length) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Dữ liệu trạng thái xử lý Dashboard không đầy đủ.");
  }
  if (rows.some(row => !row || typeof row.action_key !== "string")) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Dữ liệu trạng thái xử lý Dashboard không hợp lệ.");
  }
  const byKey = new Map(rows.map(row => [row.action_key, row]));
  if (byKey.size !== ACTION_DEFINITIONS.length) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Dữ liệu trạng thái xử lý Dashboard bị trùng.");
  }
  return ACTION_DEFINITIONS.map((definition) => {
    const row = byKey.get(definition.key);
    if (!row || ![true, false, 1, 0].includes(row.available)) {
      throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Dữ liệu trạng thái xử lý Dashboard không hợp lệ.");
    }
    const available = row.available === true || row.available === 1;
    if (!available && row.item_count !== null) {
      throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Nguồn theo dõi không sẵn sàng nhưng có số liệu.");
    }
    return {
      key: definition.key,
      label: definition.label,
      available,
      count: available ? safeCount(row.item_count, `actionItems.${definition.key}`) : null,
      href: definition.href,
    };
  });
}

async function calculateDashboard(command) {
  const filters = validator.calculateDashboard(command);
  const result = await model.readDashboardMetrics(filters);
  const summary = result.summary;
  if (!summary) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Không đọc được tổng hợp Dashboard.");
  }

  const productSales = result.bestSellers.map(row => ({
    productId: safeCount(row.product_id, "productSales.productId"),
    productName: productName(row.product_name, "productSales.productName"),
    imagePath: productImagePath(row.product_image_path, "productSales.imagePath"),
    quantity: safeCount(row.quantity, "productSales.quantity"),
    valueVnd: moneyString(row.product_value_vnd, "productSales.valueVnd"),
  }));
  const productSalesTotalVnd = productSales.reduce((total, row) => total + BigInt(row.valueVnd), 0n);
  const response = {
    heatmap: result.heatmap?.map(row => ({
      weekday: row.weekday, slot: row.slot, orders: safeCount(row.orders, "heatmap.orders"),
    })),
    voucherUsage: result.vouchers && {
      uses: safeCount(result.vouchers[0]?.total_uses ?? 0, "voucherUsage.uses"),
      discountVnd: moneyString(result.vouchers[0]?.total_discount ?? "0", "voucherUsage.discountVnd"),
      top: result.vouchers.map(row => ({
        code: row.code, status: row.status, limit: row.usage_limit, usedCount: safeCount(row.used_count, "voucherUsage.usedCount"),
        uses: safeCount(row.uses, "voucherUsage.top"),
      })),
    },
    unansweredReviews: result.reviews?.reduce((sum, row) => sum + safeCount(row.unanswered ?? 0, "unansweredReviews"), 0),
    reviewRatings: result.reviews?.map(row => ({ stars: row.rating, count: safeCount(row.reviews, "reviews") })),
    productSales,
    productSalesTotalVnd: productSalesTotalVnd.toString(),
    filter: {
      from: filters.from,
      to: filters.to,
      timeZone: filters.timeZone,
      fromUtc: filters.fromUtc.toISOString(),
      toUtcExclusive: filters.toUtc.toISOString(),
    },
    units: { currency: "VND", productQuantity: "sản phẩm/đơn vị combo" },
    revenue: {
      grossVnd: moneyString(summary.gross_revenue_vnd, "revenue"),
      label: "Doanh thu gộp VNPay Sandbox đã xác thực, trước hoàn tiền",
    },
    paidOrderCount: safeCount(summary.successful_payment_orders, "paidOrderCount"),
    averageOrderValueVnd: "0",
    totalOrders: safeCount(summary.total_orders, "totalOrders"),
    newCustomers: safeCount(summary.new_customers, "newCustomers"),
    soldProductsQuantity: safeCount(summary.sold_products_quantity, "soldProductsQuantity"),
    unpaidOrders: safeCount(summary.unpaid_orders, "unpaidOrders"),
    daily: result.daily.map(dailyRow),
    bestSellingProducts: result.bestSellers.slice(0, 5).map((row) => ({
      productId: safeCount(row.product_id, "bestSellingProducts.productId"),
      productName: productName(row.product_name, "bestSellingProducts.productName"),
      imagePath: productImagePath(row.product_image_path, "bestSellingProducts.imagePath"),
      quantity: safeCount(row.quantity, "bestSellingProducts.quantity"),
    })),
    readyToShip: {
      totalQuantity: safeCount(result.waitingSummary.total_quantity, "readyToShip.totalQuantity"),
      label: "Số lượng hiện ở trạng thái sẵn sàng giao trong các đơn không hủy tạo trong khoảng chọn",
      products: result.waitingProducts.map((row) => ({
        productId: safeCount(row.product_id, "readyToShip.productId"),
        productName: productName(row.product_name, "readyToShip.productName"),
        quantity: safeCount(row.quantity, "readyToShip.quantity"),
      })),
    },
    orderStatuses: orderStatusRows(result.orderStatuses),
    actionItems: actionRows(result.actionItems),
  };
  const grossVnd = response.revenue.grossVnd;
  response.averageOrderValueVnd = averageOrderValue(grossVnd, response.paidOrderCount);
  // Đối chiếu tổng các nhóm với tổng Dashboard trước khi trả dữ liệu cho giao diện.
  const statusTotal = response.orderStatuses.reduce((total, item) => total + item.count, 0);
  const readyProductTotal = response.readyToShip.products.reduce((total, item) => total + item.quantity, 0);
  if (!Number.isSafeInteger(statusTotal) || statusTotal !== response.totalOrders
    || !Number.isSafeInteger(readyProductTotal) || readyProductTotal !== response.readyToShip.totalQuantity) {
    throw new AppError(500, "ADMIN_DASHBOARD_DATA_INVALID", "Các nhóm trạng thái hoặc sản phẩm không khớp tổng Dashboard.");
  }
  return response;
}
module.exports = { calculateDashboard };
