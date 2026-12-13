const cartModel = require("../../models/cart/cart.model");
const validator = require("../../validators/cart/read.validator");
const { calculateLineAmounts } = require("../orders/pricing.service");
const { classifyLine } = require("./line-check.service");
// Quyên: đọc giỏ thuộc tài khoản đang đăng nhập.
// Giá không lưu trong giỏ: mỗi lần đọc lấy giá và phụ thu hiện hành từ bảng sản phẩm.
// Tạm tính chỉ gồm tiền hàng; voucher và phí giao tính khi tạo đơn.
// Mỗi dòng có trạng thái hoàn thiện ảnh và cờ checkout_eligible (QUY TẮC THIẾT KẾ 8.2, Bảng 6):
// chỉ dòng "Đã hoàn thiện" mới được chọn thanh toán; "Chọn tất cả" ở giao diện chỉ chọn các dòng này.

function parseOptions(optionsJson) {
  try {
    const value = JSON.parse(optionsJson || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

// Gom lựa chọn theo sản phẩm: { [productId]: { [optionCode]: { label, active, values: { [valueCode]: {...} } } } }
function indexOptions(rows) {
  const byProduct = {};
  for (const row of rows) {
    const product = (byProduct[row.product_id] ||= {});
    const option = (product[row.option_code] ||= { label: row.option_label, active: Boolean(row.option_active), values: {} });
    if (row.value_code) {
      option.values[row.value_code] = {
        label: row.value_label,
        surcharge: Number(row.surcharge),
        active: Boolean(row.value_active),
      };
    }
  }
  return byProduct;
}

function describeLine(row, optionIndex, components, userId) {
  const chosen = parseOptions(row.options_json);
  const productOptions = optionIndex[row.product_id] || {};
  const options = [];
  const surcharges = [];
  let unavailableReason = row.product_active ? null : "Sản phẩm đã ngừng bán.";
  for (const [optionCode, valueCode] of Object.entries(chosen)) {
    const option = productOptions[optionCode];
    const value = option?.values[valueCode];
    if (!option || !value || !option.active || !value.active) {
      unavailableReason ||= "Lựa chọn của sản phẩm không còn áp dụng.";
      continue;
    }
    options.push({
      option_code: optionCode,
      option_label: option.label,
      value_code: valueCode,
      value_label: value.label,
      surcharge: value.surcharge,
    });
    surcharges.push(value.surcharge);
  }
  const amounts = calculateLineAmounts({ basePrice: row.sale_price ?? row.base_price, surcharges, quantity: row.quantity });
  const state = classifyLine({ row, components, unavailableReason, userId });
  return {
    cart_item_id: row.cart_item_id,
    product_id: row.product_id,
    product_name: row.product_name,
    image_path: row.image_path || null,
    options,
    quantity: row.quantity,
    unit_price: amounts.unitPrice,
    ...(row.campaign_id != null ? { original_unit_price: Number(row.base_price), promotion_id: row.campaign_id } : {}),
    surcharge_per_unit: amounts.surchargePerUnit,
    line_total: amounts.lineTotal,
    design_id: row.design_id,
    version_id: row.version_id,
    combo_group_id: row.combo_group_id,
    components: components.map((item) => ({
      component_no: item.component_no,
      design_id: item.design_id,
      version_id: item.version_id,
      preview_file_id: item.preview_file_id,
    })),
    preview_file_id: row.preview_file_id,
    memory_id: row.memory_id,
    personal_note: row.personal_note || "",
    available: !unavailableReason,
    unavailable_reason: unavailableReason,
    status: state.status,
    status_label: state.status_label,
    action: state.action,
    checkout_eligible: state.checkout_eligible,
    updated_at: row.updated_at,
  };
}

// Dùng chung cho GET /api/cart và kết quả trả về sau khi thêm/sửa/xóa.
async function buildCartView(userId, transaction) {
  const rows = await cartModel.findOwnedCart({ userId }, transaction);
  if (rows.length === 0) {
    return {
      items: [], total_quantity: 0, subtotal: 0, currency: "VND", has_unavailable_items: false,
      eligible_count: 0, has_unready_items: false,
    };
  }
  // Chạy lần lượt: một transaction của mssql không cho chạy song song nhiều câu lệnh.
  const componentRows = await cartModel.findOwnedCartComponents({ userId }, transaction);
  const optionRows = await cartModel.findOptionsForCart({ userId }, transaction);
  const optionIndex = indexOptions(optionRows);
  const items = rows.map((row) =>
    describeLine(row, optionIndex, componentRows.filter((item) => item.cart_item_id === row.cart_item_id), userId));
  const available = items.filter((item) => item.available);
  return {
    items,
    total_quantity: available.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: available.reduce((sum, item) => sum + item.line_total, 0),
    currency: "VND",
    has_unavailable_items: available.length !== items.length,
    // Số dòng được phép chọn thanh toán và có dòng nào còn thiếu ảnh/chưa hoàn thiện hay không.
    eligible_count: items.filter((item) => item.checkout_eligible).length,
    has_unready_items: items.some((item) => !item.checkout_eligible),
  };
}

async function getCart(command) {
  const { userId } = validator.getCart(command);
  return buildCartView(userId, command?.transaction);
}

module.exports = { getCart, buildCartView };
