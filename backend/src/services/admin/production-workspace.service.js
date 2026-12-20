// Tách trạng thái thanh toán, sản xuất và file; chỉ cung cấp preview phù hợp với phiên bản đã mua.
const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/admin/print.validator');
const { ORDER_STATUS_LABELS } = require('../orders/state.service');
const MAX_BYTES = 20_971_520;
const paymentLabels = { paid: 'Đã thanh toán', unpaid: 'Chưa thanh toán', needs_review: 'Đang đối soát', refund_requested: 'Yêu cầu hoàn tiền', refunded: 'Đã hoàn tiền' };
const fileLabels = { ready: 'Sẵn sàng', missing: 'Chưa có file', processing: 'Đang xử lý file', failed: 'File lỗi', invalid: 'File không hợp lệ', blocked: 'Chờ PNG có QR' };

function validFile(row, kind) {
  const bytes = Number(row[`${kind}_size_bytes`]);
  return Boolean(row[`${kind}_file_id`]) && row[`${kind}_user_id`] === row.user_id &&
    row[`${kind}_purpose`] === kind && row[`${kind}_status`] === 'ready' &&
    row[`${kind}_deleted_at`] === null && row[`${kind}_mime_type`] === 'image/png' &&
    Number.isSafeInteger(bytes) && bytes > 0 && bytes <= MAX_BYTES &&
    Number.isSafeInteger(row[`${kind}_width`]) && row[`${kind}_width`] > 0 &&
    Number.isSafeInteger(row[`${kind}_height`]) && row[`${kind}_height`] > 0 &&
    typeof row[`${kind}_storage_key`] === 'string' && row[`${kind}_storage_key`].length > 0;
}
function fileState(row) {
  if (!row.snapshot_valid) return 'invalid';
  if (row.product_id === 7 && !qrPrintReady(row)) {
    if (row.order_print_status === 'processing') return 'processing';
    if (row.order_print_status === 'failed') return 'failed';
    return 'blocked';
  }
  if (!row.print_file_id) return 'missing';
  if (['pending', 'verifying', 'processing'].includes(row.print_status)) return 'processing';
  if (row.print_status === 'failed') return 'failed';
  return validFile(row, 'print') ? 'ready' : 'invalid';
}
// SP7 phải dùng PNG đã ghép QR của dòng đơn, khác PNG gốc của phiên bản thiết kế.
function qrPrintReady(row) {
  return row.qr_linked && row.order_print_status === 'ready' &&
    Boolean(row.print_file_id) && row.print_file_id !== row.design_print_file_id;
}
function blocked(row) {
  if (!row.snapshot_valid) return ['PRINT_SNAPSHOT_INVALID', 'Chưa có phiên bản hợp lệ khớp bản đã mua.'];
  if (row.order_status === 'cancelled') return ['PRINT_ORDER_CANCELLED', 'Đơn hàng đã hủy.'];
  if (row.payment_status !== 'paid') return ['PRINT_PAYMENT_REQUIRED', 'Chỉ tải file khi đơn hàng đã thanh toán hợp lệ.'];
  if (row.product_id === 7 && !qrPrintReady(row)) return ['PRINT_QR_NOT_READY',
    !row.qr_linked ? 'Chưa có liên kết QR hợp lệ của dòng đơn.' :
      row.order_print_status === 'processing' ? 'File PNG có QR của dòng đơn đang được xử lý.' :
        row.order_print_status === 'failed' ? 'Tạo file PNG có QR của dòng đơn gặp lỗi. Chưa thể tải file.' :
          'Chờ PNG đã ghép QR của đúng phiên bản đã mua và dòng đơn.'];
  if (!validFile(row, 'print')) return ['PRINT_FILE_NOT_READY', 'File PNG sản xuất chưa sẵn sàng hoặc metadata không hợp lệ.'];
  return null;
}
function resourceUrl(row, suffix = '') {
  return `/api/admin/orders/${row.order_id}/print${suffix}?item_id=${row.order_item_id}` +
    (row.component_no == null ? '' : `&component_no=${row.component_no}`);
}
function project(row) {
  const denied = blocked(row), status = fileState(row);
  return { order_id: row.order_id, order_code: row.order_code, order_item_id: row.order_item_id,
    component_no: row.component_no, product_id: row.product_id, product_name: row.product_name_snapshot,
    component_label: row.product_id === 8 ? (row.component_no === 1 ? 'Photostrip' : 'Khung') : 'Một mặt',
    design_id: row.design_id, design_code: row.design_id ? `DES-${row.design_id}` : null,
    version_id: row.version_id, version_no: row.version_no, physical_size: row.physical_size,
    payment_status: row.payment_status, payment_label: paymentLabels[row.payment_status] || 'Chưa xác định',
    production_status: row.order_status, production_label: ORDER_STATUS_LABELS[row.order_status] || 'Chưa xác định',
    file_status: status, file_label: fileLabels[status], qr_linked: Boolean(row.qr_linked),
    updated_at: row.updated_at, preview_url: row.snapshot_valid && validFile(row, 'preview') ? resourceUrl(row, '/preview') : null,
    print_file_id: row.print_file_id, print_size_bytes: row.print_size_bytes,
    // Đủ điều kiện nội bộ chưa đồng nghĩa đã bật tải; frontend còn phải xác nhận qua danh sách print-files.
    download_eligible: !denied, download_enabled: false,
    download_reason: denied?.[1] || 'Đang chờ xác nhận file sản xuất của đơn hàng.',
    download_error: denied?.[0] || 'PRINT_FILES_CONFIRMATION_REQUIRED', download_url: null };
}

function createPrintService({ model = require('../../models/admin/production-workspace.model'), storage = require('../uploads/r2-storage.service') } = {}) {
  async function select(command) {
    const input = validator.selection(command), row = await model.findApprovedPrint(input);
    if (!row || row.order_id !== input.orderId || row.order_item_id !== input.itemId ||
        (row.component_no ?? null) !== input.componentNo)
      throw new AppError(404, 'PRINT_JOB_NOT_FOUND', 'Không tìm thấy dòng đơn hoặc thành phần đã chọn.');
    return { input, row };
  }
  async function listPrintJobs(command) {
    const input = validator.list(command), rows = (await model.listPrintJobs(input)).map(project);
    // Thống kê trên toàn bộ hàng của truy vấn từ khóa; các lọc trạng thái và phân trang áp dụng sau đó.
    const summary = { total: rows.length, waiting: rows.filter(r => r.production_status === 'approved').length,
      in_production: rows.filter(r => r.production_status === 'in_production').length,
      file_errors: rows.filter(r => ['failed', 'invalid', 'blocked'].includes(r.file_status)).length };
    const filtered = rows.filter(r => (!input.fileStatus || r.file_status === input.fileStatus || (input.fileStatus === 'error' && ['failed', 'invalid'].includes(r.file_status))) &&
      (!input.productionStatus || r.production_status === input.productionStatus) &&
      (!input.paymentStatus || r.payment_status === input.paymentStatus));
    return { items: filtered.slice((input.page - 1) * input.pageSize, input.page * input.pageSize),
      total: filtered.length, page: input.page, page_size: input.pageSize, summary };
  }
  async function readPrintDetail(command) {
    const { input, row } = await select(command);
    return { ...project(row), history: await model.findOrderHistory(input),
      can_start_production: false, can_retry_file: false };
  }
  async function readPreview(command) {
    const { row } = await select(command);
    if (!row.snapshot_valid || !validFile(row, 'preview'))
      throw new AppError(409, 'PRINT_PREVIEW_NOT_READY', 'Chưa có ảnh xem trước của phiên bản đã mua.');
    const image = await storage.readObjectStream({ storageKey: row.preview_storage_key, maxBytes: MAX_BYTES });
    if (image.contentLength !== Number(row.preview_size_bytes)) {
      image.body.destroy?.();
      throw new AppError(422, 'PRINT_FILE_METADATA_INVALID', 'Kích thước PNG không khớp metadata.');
    }
    return { ...image, mimeType: 'image/png', filename: `memoria-order-${row.order_id}-item-${row.order_item_id}${row.component_no ? `-component-${row.component_no}` : ''}-v${row.version_no}.png` };
  }
  return { listPrintJobs, readPrintDetail, readPreview };
}
module.exports = { ...createPrintService(), createPrintService };
