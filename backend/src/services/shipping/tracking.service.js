const { AppError } = require("../../utils/app-error");
const db = require("../../models/payments/db-session.model");
const orderModel = require("../../models/payments/order-payment.model");
const shipmentModel = require("../../models/shipping/shipment.model");
const validator = require("../../validators/shipping/tracking.validator");
// Vũ Huy: dữ liệu vận chuyển — một lô cho một đơn demo, trạng thái theo thứ tự, lịch sử mỗi lần đổi.
// Trạng thái giao hàng tách hoàn toàn khỏi thanh toán/COD: không đổi payment_status, không đổi
// collection_status, không đổi order_status. Không tạo mã vận đơn giả, không tự chọn hãng.

// Điều kiện chuyển trạng thái (returning/returned chỉ dùng khi quy trình hoàn hàng được xác nhận).
const TRANSITIONS = {
  not_ready: ["ready_to_ship"],
  ready_to_ship: ["shipping"],
  shipping: ["delivered", "delivery_failed"],
  delivery_failed: ["shipping"],
  delivered: [],
};

// Leader 11/12: đơn VNPay phải đã thanh toán (payment_status = paid, đọc từ DB) trước khi sang ready_to_ship.
// Đặc tả GĐ1: ready_to_ship là "đã đóng gói, sau khi sản xuất xong" nên đơn phải đã vào sản xuất
// (order_status do Quyên quản lý; ở đây chỉ đọc, không cập nhật).
const READY_TO_SHIP_ORDER_STATUSES = ["in_production", "handed_over"];

function assertReadyToShip(order) {
  if (order.payment_method !== "VNPAY") return; // đơn COD cũ giữ quy tắc trước đây; không tạo COD mới
  if (order.payment_status === "needs_review") {
    throw new AppError(409, "PAYMENT_UNDER_REVIEW", "Thanh toán của đơn đang chờ đối soát, chưa thể chuẩn bị giao.");
  }
  if (order.payment_status !== "paid") {
    throw new AppError(409, "ORDER_NOT_PAID", "Đơn VNPay chưa được xác nhận thanh toán, chưa thể chuyển sang Sẵn sàng giao.");
  }
  if (!READY_TO_SHIP_ORDER_STATUSES.includes(order.order_status)) {
    throw new AppError(409, "ORDER_NOT_IN_PRODUCTION", "Đơn chưa vào sản xuất, chưa thể chuyển sang Sẵn sàng giao.");
  }
}

function shipmentView(shipment, extra = {}) {
  return {
    shipment_id: shipment.shipment_id,
    order_id: shipment.order_id,
    status: shipment.status,
    carrier: shipment.carrier,
    tracking_code: shipment.tracking_code,
    shipped_at: shipment.shipped_at,
    delivered_at: shipment.delivered_at,
    attempt_count: shipment.attempt_count,
    updated_by: shipment.updated_by,
    updated_at: shipment.updated_at,
    ...extra,
  };
}

// Hàm cho transaction tạo đơn của Quyên (bước 10): tạo lô not_ready, ghi lịch sử đầu tiên.
// Gọi lặp trên cùng đơn trả lô sẵn có, không tạo trùng. Không commit/rollback.
async function createShipment(transaction, input) {
  db.requireTransaction(transaction, "createShipment");
  const { orderId, actorUserId } = validator.createShipment(input);
  const existing = await shipmentModel.findShipment({ orderId, lock: true }, transaction);
  if (existing) return shipmentView(existing, { created: false });
  const shipment = await shipmentModel.insertShipment({ orderId, actorUserId }, transaction);
  if (!shipment) {
    const again = await shipmentModel.findShipment({ orderId }, transaction);
    return shipmentView(again, { created: false });
  }
  await shipmentModel.insertStatusHistory(
    { shipmentId: shipment.shipment_id, fromStatus: null, toStatus: "not_ready", actorUserId, reason: "Tạo đơn" },
    transaction,
  );
  return shipmentView(shipment, { created: true });
}

// GET /api/shipping/:orderId — chủ đơn hoặc Admin.
async function getShipment(command) {
  const { orderId } = validator.getShipment(command);
  const user = command.user;
  const order = await orderModel.findOrderForPayment({ orderId });
  if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
  if (!user || (user.role !== "admin" && order.user_id !== user.id)) {
    throw new AppError(403, "FORBIDDEN", "Bạn không có quyền xem vận chuyển của đơn này.");
  }
  const shipment = await shipmentModel.findShipment({ orderId });
  if (!shipment) throw new AppError(404, "SHIPMENT_NOT_FOUND", "Đơn chưa có thông tin vận chuyển.");
  const { history, deliveryAttempts } = await shipmentModel.listShipmentHistory({ shipmentId: shipment.shipment_id });
  // ID nhân viên nội bộ (recorded_by, updated_by) chỉ trả khi vai trò được xác định là admin;
  // khách hàng hoặc vai trò không rõ thì bỏ các trường này khỏi phản hồi (dữ liệu DB giữ nguyên).
  const isAdmin = user.role === "admin";
  const view = shipmentView(shipment, {
    order_code: order.order_code,
    allowed_next_statuses: TRANSITIONS[shipment.status] || [],
    history: history.map((h) => ({ from_status: h.from_status, to_status: h.to_status, reason: h.reason, created_at: h.created_at })),
    delivery_attempts: isAdmin ? deliveryAttempts : deliveryAttempts.map(({ recorded_by, ...rest }) => rest),
  });
  if (!isAdmin) delete view.updated_by;
  return view;
}

// Cập nhật vận chuyển — route Admin: PATCH /api/shipping/admin/:orderId (admin-shipment.service.js).
async function updateShipment(command) {
  const user = command?.user;
  if (!user) throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  if (user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Chỉ Admin được cập nhật vận chuyển.");
  const input = validator.updateShipment(command);

  return db.runInTransaction(undefined, async (transaction) => {
    // Khóa đơn trước rồi mới khóa lô vận chuyển (cùng thứ tự với IPN) để điều kiện thanh toán
    // được đọc và giữ nguyên trong suốt giao dịch cập nhật.
    const order = await orderModel.findOrderForPayment({ orderId: input.orderId, lock: true }, transaction);
    if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
    const shipment = await shipmentModel.findShipment({ orderId: input.orderId, lock: true }, transaction);
    if (!shipment) throw new AppError(404, "SHIPMENT_NOT_FOUND", "Đơn chưa có thông tin vận chuyển.");
    const now = new Date();
    const next = {
      shipmentId: shipment.shipment_id,
      fromStatus: shipment.status,
      toStatus: shipment.status,
      carrier: input.carrier ?? shipment.carrier,
      trackingCode: input.trackingCode ?? shipment.tracking_code,
      shippedAt: shipment.shipped_at,
      deliveredAt: shipment.delivered_at,
      attemptCount: shipment.attempt_count,
      actorUserId: user.id,
    };

    if (input.toStatus) {
      if (input.toStatus === shipment.status) {
        throw new AppError(409, "SHIPMENT_STATUS_UNCHANGED", "Đơn đã ở trạng thái giao hàng này.");
      }
      if (!(TRANSITIONS[shipment.status] || []).includes(input.toStatus)) {
        throw new AppError(409, "SHIPMENT_TRANSITION_INVALID", `Không chuyển được từ ${shipment.status} sang ${input.toStatus}.`);
      }
      if (order.order_status === "cancelled") {
        throw new AppError(409, "ORDER_CANCELLED", "Đơn đã hủy, không cập nhật giao hàng.");
      }
      if (input.toStatus === "ready_to_ship") assertReadyToShip(order);
      next.toStatus = input.toStatus;
      if (input.toStatus === "shipping" && !next.shippedAt) next.shippedAt = now;
      if (input.toStatus === "delivered") {
        // Thời điểm Admin ghi nhận đã giao, không phải thời điểm giao thực tế; COD không dùng làm căn cứ.
        next.deliveredAt = now;
        next.attemptCount = shipment.attempt_count + 1;
      }
      if (input.toStatus === "delivery_failed") {
        if (!input.failureReason || !input.nextAction) {
          throw new AppError(400, "DELIVERY_FAILURE_DETAILS_REQUIRED", "Giao thất bại phải có lý do và hướng xử lý.");
        }
        next.attemptCount = shipment.attempt_count + 1;
      }
    }

    const saved = await shipmentModel.saveShipment(next, transaction);
    if (!saved) throw new AppError(409, "SHIPMENT_CHANGED", "Thông tin vận chuyển vừa thay đổi, vui lòng tải lại.");
    if (input.toStatus) {
      const reason = input.toStatus === "delivery_failed" ? input.failureReason : input.reason;
      await shipmentModel.insertStatusHistory(
        { shipmentId: shipment.shipment_id, fromStatus: shipment.status, toStatus: input.toStatus, actorUserId: user.id, reason },
        transaction,
      );
      if (input.toStatus === "delivery_failed") {
        await shipmentModel.insertDeliveryAttempt(
          {
            shipmentId: shipment.shipment_id,
            attemptNo: next.attemptCount,
            attemptedAt: input.attemptedAt ?? now,
            failureReason: input.failureReason,
            nextAction: input.nextAction,
            recordedBy: user.id,
          },
          transaction,
        );
      }
    }
    return shipmentView(saved, { allowed_next_statuses: TRANSITIONS[saved.status] || [] });
  });
}

module.exports = { createShipment, getShipment, updateShipment, SHIPMENT_TRANSITIONS: TRANSITIONS, READY_TO_SHIP_ORDER_STATUSES };
