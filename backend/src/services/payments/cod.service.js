const { AppError } = require("../../utils/app-error");
const db = require("../../models/payments/db-session.model");
const orderModel = require("../../models/payments/order-payment.model");
const codModel = require("../../models/payments/cod-collection.model");
const shipmentModel = require("../../models/shipping/shipment.model");
const validator = require("../../validators/payments/cod.validator");
// Vũ Huy: đăng ký COD và xác nhận thu COD.
// - Tạo đơn COD: payment_status giữ `unpaid`, collection_status = `not_collected`.
// - Chỉ Admin xác nhận thu, sau khi giao `delivered`, có số thực thu và căn cứ.
// - Thu đủ: `paid` + `collected`. Lệch tiền: `needs_review` + `mismatch`, không sửa grand_total.
// - Không đổi order_status (Quyên). Không chặn đơn cá nhân hóa.

function toAmount(value) {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new AppError(500, "ORDER_TOTAL_INVALID", "Tổng tiền của đơn không hợp lệ.");
  }
  return amount;
}

function codView(order, record, created) {
  return {
    order_id: order.order_id,
    order_code: order.order_code,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    amount_due: toAmount(order.grand_total),
    cod_id: record.cod_id,
    collection_status: record.collection_status,
    created,
  };
}

// Phần dùng chung giữa API và transaction tạo đơn.
async function ensureCodCollection(transaction, orderId, user) {
  const order = await orderModel.findOrderForPayment({ orderId, lock: true }, transaction);
  if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
  if (user && user.role !== "admin" && order.user_id !== user.id) {
    throw new AppError(403, "FORBIDDEN", "Bạn không có quyền thao tác trên đơn này.");
  }
  if (order.payment_method !== "COD") {
    throw new AppError(400, "PAYMENT_METHOD_MISMATCH", "Đơn này không dùng phương thức COD.");
  }
  if (order.order_status === "cancelled") {
    throw new AppError(409, "ORDER_NOT_ACTIVE", "Đơn đã hủy, không đăng ký thu COD.");
  }
  const existing = await codModel.findCodCollection({ orderId, lock: true }, transaction);
  if (existing) return codView(order, existing, false);
  const inserted = await codModel.insertCodCollection({ orderId }, transaction);
  if (!inserted) {
    // Bản ghi vừa được tạo bởi yêu cầu đồng thời: đọc lại, không tạo trùng.
    const again = await codModel.findCodCollection({ orderId }, transaction);
    return codView(order, again, false);
  }
  return codView(order, inserted, true);
}

// POST /api/payments/cod — chủ đơn hoặc Admin. Gọi lặp trả bản ghi sẵn có (created=false).
async function registerCod(command) {
  const { orderId } = validator.registerCod(command);
  return db.runInTransaction(undefined, (transaction) => ensureCodCollection(transaction, orderId, command.user));
}

// Hàm cho transaction tạo đơn của Quyên (bước 10). Bắt buộc transaction; không commit/rollback.
async function createCodCollection(transaction, input) {
  db.requireTransaction(transaction, "createCodCollection");
  const { orderId } = validator.createCodCollection(input);
  return ensureCodCollection(transaction, orderId, undefined);
}

// Xác nhận thu COD — dành cho service Admin (Cường) gọi; chưa có route riêng.
async function recordCodCollection(command) {
  const user = command?.user;
  if (!user) throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  if (user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Chỉ Admin được xác nhận thu COD.");
  const input = validator.recordCodCollection(command);
  if (input.collectedAt.getTime() > Date.now()) {
    throw new AppError(400, "COD_COLLECTED_AT_INVALID", "Thời điểm thu tiền không được ở tương lai.");
  }

  return db.runInTransaction(undefined, async (transaction) => {
    const order = await orderModel.findOrderForPayment({ orderId: input.orderId, lock: true }, transaction);
    if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
    if (order.payment_method !== "COD") {
      throw new AppError(400, "PAYMENT_METHOD_MISMATCH", "Đơn này không dùng phương thức COD.");
    }
    const record = await codModel.findCodCollection({ orderId: input.orderId, lock: true }, transaction);
    if (!record) throw new AppError(404, "COD_NOT_REGISTERED", "Đơn chưa có bản ghi thu COD.");
    if (record.collection_status !== "not_collected") {
      throw new AppError(409, "COD_ALREADY_CONFIRMED", "Khoản thu COD của đơn đã được xác nhận trước đó.");
    }
    if (order.payment_status !== "unpaid") {
      throw new AppError(409, "PAYMENT_STATUS_CONFLICT", "Trạng thái thanh toán của đơn không còn ở mức chưa thu.");
    }
    const shipment = await shipmentModel.findShipment({ orderId: input.orderId }, transaction);
    if (!shipment || shipment.status !== "delivered") {
      throw new AppError(409, "SHIPMENT_NOT_DELIVERED", "Chỉ xác nhận thu COD khi đơn đã giao thành công.");
    }
    // Không so collected_at với shipments.delivered_at: delivered_at là lúc Admin ghi nhận trạng thái,
    // không phải lúc giao thực tế, nên Admin cập nhật muộn không được làm khoản thu hợp lệ bị từ chối.

    const amountDue = toAmount(order.grand_total);
    const matched = input.collectedAmount === amountDue;
    if (!matched && !input.note) {
      throw new AppError(400, "COD_NOTE_REQUIRED", "Số tiền thực thu khác số phải thu: bắt buộc ghi nguyên nhân.");
    }
    const saved = await codModel.recordCodReceipt(
      {
        orderId: input.orderId,
        collectionStatus: matched ? "collected" : "mismatch",
        collectedAmount: input.collectedAmount,
        collectedAt: input.collectedAt,
        confirmedBy: user.id,
        evidenceRef: input.evidenceRef,
        note: input.note,
      },
      transaction,
    );
    if (!saved) throw new AppError(409, "COD_ALREADY_CONFIRMED", "Khoản thu COD của đơn đã được xác nhận trước đó.");

    const toStatus = matched ? "paid" : "needs_review";
    const changed = await orderModel.updateOrderPaymentStatus(
      { orderId: input.orderId, fromStatus: "unpaid", toStatus },
      transaction,
    );
    if (!changed) throw new AppError(409, "PAYMENT_STATUS_CHANGED", "Trạng thái thanh toán của đơn vừa thay đổi, vui lòng tải lại.");

    return {
      order_id: order.order_id,
      order_code: order.order_code,
      amount_due: amountDue,
      collected_amount: input.collectedAmount,
      collection_status: saved.collection_status,
      payment_status: toStatus,
      confirmed_by: saved.confirmed_by,
      confirmed_at: saved.confirmed_at,
      evidence_ref: saved.evidence_ref,
      note: saved.note,
    };
  });
}

module.exports = { registerCod, createCodCollection, recordCodCollection };
