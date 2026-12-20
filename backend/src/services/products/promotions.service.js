// Chuẩn hóa khuyến mãi và chuyển lỗi nghiệp vụ SQL thành phản hồi API phù hợp.
const { AppError } = require("../../utils/app-error");
const model = require("../../models/products/promotions.model");
const validation = require("../../validators/products/promotions.validator");

const failures = {
  52410: [404, "PROMOTION_NOT_FOUND", "Không tìm thấy chương trình khuyến mãi."],
  52411: [409, "PROMOTION_CHANGED", "Chương trình vừa được cập nhật. Tải lại danh sách trước khi sửa."],
  52412: [409, "PROMOTION_PRODUCT_INVALID", "Hãy chọn sản phẩm đang bán và mức giảm tạo giá bán dương, thấp hơn giá gốc."],
  52413: [409, "PROMOTION_OVERLAP", "Có sản phẩm trùng lịch khuyến mãi. Đổi thời gian hoặc bỏ chọn sản phẩm đó."],
  52414: [409, "PROMOTION_BUSY", "Khuyến mãi đang được cập nhật. Vui lòng thử lại."],
  52415: [409, "PROMOTION_ENDED", "Chương trình đã kết thúc. Hãy đổi thời gian trước khi kích hoạt."],
};

function view(row) {
  return {
    id: row.campaign_id, name: row.name, description: row.description,
    type: row.discount_type, value: Number(row.discount_value), start_at: row.start_at, end_at: row.end_at,
    is_active: row.is_active, updated_at: row.updated_at,
    product_ids: JSON.parse(row.products_json).map(({ product_id }) => product_id),
  };
}

async function list() { return (await model.list()).map(view); }

async function detail({ params }) {
  const row = await model.detail(validation.id(params.id));
  if (!row) throw new AppError(...failures[52410]);
  return view(row);
}

async function write(mode, data) {
  try {
    return view(await model.write(mode, data));
  } catch (error) {
    if (failures[error.number]) throw new AppError(...failures[error.number]);
    throw error;
  }
}

module.exports = {
  list, detail, products: model.products,
  create: (command) => write("create", validation.create(command)),
  update: (command) => write("update", validation.update(command)),
  status: (command) => write("status", validation.status(command)),
};
