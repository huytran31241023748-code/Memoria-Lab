const { listAccountDesigns } = require('../../models/designs/account.model');
const { AppError } = require('../../utils/app-error');

function createAccountDesignService(list = listAccountDesigns) {
  return async function getAccountDesigns({ user }) {
    // Phải xác định được chủ tài khoản trước khi truy vấn thiết kế.
    if (!Number.isSafeInteger(user?.id) || user.id < 1) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
    }
    // Nhóm bản nháp theo mã thiết kế, nhóm sản phẩm đã mua theo dòng đơn để gom đủ thành phần.
    const cards = new Map();
    for (const row of await list(user.id)) {
      const ordered = row.order_item_id != null;
      const key = ordered ? `order-${row.order_item_id}` : `draft-${row.design_id}`;
      if (!cards.has(key)) {
        cards.set(key, {
          status: ordered ? 'ordered' : 'draft',
          ...(!ordered && { design_id: row.design_id, version_id: row.version_id }),
          product_name: row.product_name,
          product_id: row.product_id,
          physical_size: row.product_id === 8 ? null : row.physical_size,
          updated_at: row.updated_at,
          // Chỉ mở Studio cho bản nháp thuộc nhóm sản phẩm hỗ trợ chỉnh sửa trực tiếp.
          edit_url: !ordered && [1, 2, 3, 5].includes(row.product_id) ? `/studio.html?designId=${row.design_id}` : null,
          order_code: row.order_code ?? null,
          ordered_at: row.ordered_at ?? null,
          paid_at: row.paid_at ?? null,
          order_url: ordered ? `/order-result.html?order=${row.order_id}` : null,
          memory_url: row.memory_eligible ? `/memory-edit.html?order_item_id=${row.order_item_id}` : null,
          memory_active: row.memory_active === true,
          files: [],
        });
      }
      // Tạo liên kết theo đúng phiên bản. SP7 phải dùng bản in có QR riêng của dòng đơn.
      const base = `/api/designs/${row.design_id}/assets/${row.version_id}`;
      cards.get(key).files.push({
        component_no: row.component_no ?? null,
        preview_url: row.preview_ready ? `${base}/preview` : null,
        download_url: ordered && row.print_ready && row.product_id !== 7 ? `${base}/print` : null,
      });
    }
    // Sắp xếp tệp theo thứ tự thành phần để hiển thị đúng bộ sản phẩm.
    for (const card of cards.values()) card.files.sort((a, b) => a.component_no - b.component_no);
    return [...cards.values()];
  };
}

module.exports = { createAccountDesignService, getAccountDesigns: createAccountDesignService() };
