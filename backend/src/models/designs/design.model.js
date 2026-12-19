const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");

// Dùng chung truy vấn SQL có thể tham gia transaction và chuẩn hóa lỗi kết nối/lưu trữ.
async function queryDesign(bind, text, transaction) {
  try {
    const request = transaction
      ? new database.sql.Request(transaction)
      : (await database.getPool()).request();
    bind(request);
    return await request.query(text);
  } catch {
    throw new AppError(
      503,
      "DESIGN_STORAGE_UNAVAILABLE",
      "Dữ liệu thiết kế chưa sẵn sàng. Vui lòng thử lại.",
    );
  }
}

// Xác nhận mã sản phẩm tồn tại trước khi tạo thiết kế.
async function productExists({ productId }, transaction) {
  const result = await queryDesign(
    (request) => request.input("product_id", database.sql.Int, productId),
    "SELECT TOP (1) product_id FROM dbo.products WHERE product_id = @product_id;",
    transaction,
  );
  return result.recordset.length > 0;
}

// Chọn mẫu đã xác nhận, gắn với sản phẩm; mẫu cũ chỉ được dùng lại theo điều kiện truy vấn.
async function findTemplateForProduct({ templateId, templateCode, productId, savedTemplateId = null }, transaction) {
  const result = await queryDesign((request) => {
    request.input("template_id", database.sql.Int, templateId);
    request.input("saved_template_id", database.sql.Int, savedTemplateId);
    request.input("template_code", database.sql.VarChar(64), templateCode);
    request.input("product_id", database.sql.Int, productId);
  }, `
    SELECT TOP (1) t.template_id, t.physical_size
    FROM dbo.templates AS t
    JOIN dbo.template_products AS tp ON tp.template_id = t.template_id
    WHERE ((@template_id IS NOT NULL AND t.template_id = @template_id)
        OR (@template_code IS NOT NULL AND t.template_code = @template_code))
      AND tp.product_id = @product_id
      AND (t.is_active = 1 OR (t.template_id = @template_id AND t.template_id = @saved_template_id))
      AND t.license_status = 'confirmed'
    ORDER BY t.template_version DESC, t.template_id DESC;
  `, transaction);
  return result.recordset[0] || null;
}

// Tạo nhóm liên kết các thiết kế thành phần của một combo.
async function insertComboGroup({ userId }, transaction) {
  const result = await queryDesign((request) => {
    request.input("user_id", database.sql.Int, userId);
  }, `
    INSERT INTO dbo.combo_groups (user_id)
    OUTPUT INSERTED.combo_group_id
    VALUES (@user_id);
  `, transaction);
  return result.recordset[0];
}

// Kiểm tra quyền sở hữu nhóm combo trong transaction hiện tại.
async function ownsComboGroup({ comboGroupId, userId }, transaction) {
  const result = await queryDesign((request) => {
    request.input("combo_group_id", database.sql.Int, comboGroupId);
    request.input("user_id", database.sql.Int, userId);
  }, `
    SELECT TOP (1) combo_group_id
    FROM dbo.combo_groups WITH (UPDLOCK, HOLDLOCK)
    WHERE combo_group_id = @combo_group_id AND user_id = @user_id;
  `, transaction);
  return result.recordset.length > 0;
}

// Tạo bản ghi thiết kế gắn với người dùng, sản phẩm và nhóm combo nếu có.
async function insertDesign({ userId, productId, comboGroupId }, transaction) {
  const result = await queryDesign((request) => {
    request.input("user_id", database.sql.Int, userId);
    request.input("product_id", database.sql.Int, productId);
    request.input("combo_group_id", database.sql.Int, comboGroupId);
  }, `
    INSERT INTO dbo.designs (user_id, product_id, combo_group_id)
    OUTPUT INSERTED.design_id, INSERTED.created_at
    VALUES (@user_id, @product_id, @combo_group_id);
  `, transaction);
  return result.recordset[0];
}

// Khóa và đọc thiết kế thuộc người dùng để hỗ trợ các thao tác cập nhật an toàn.
async function findOwnedDesignForUpdate({ designId, userId }, transaction) {
  const result = await queryDesign((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("user_id", database.sql.Int, userId);
  }, `
    SELECT d.design_id, d.user_id, d.product_id, d.combo_group_id,
      d.created_at, u.display_name AS owner_name
    FROM dbo.designs AS d WITH (UPDLOCK, HOLDLOCK)
    JOIN dbo.users AS u ON u.user_id = d.user_id
    WHERE d.design_id = @design_id AND d.user_id = @user_id;
  `, transaction);
  return result.recordset[0] || null;
}

// Đọc phiên bản yêu cầu hoặc phiên bản mới nhất, rồi dựng liên kết ảnh nguồn từ dữ liệu đã lưu.
async function getOwnedDesign({ designId, userId, versionId = null }) {
  const result = await queryDesign((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("user_id", database.sql.Int, userId);
    request.input("version_id", database.sql.Int, versionId);
  }, `
    SELECT
      d.design_id, d.user_id, d.product_id, d.combo_group_id, d.created_at,
      u.display_name AS owner_name,
      v.version_id, v.version_no, v.template_id, v.physical_size,
      t.template_code, t.template_version, t.config_json AS template_config_json,
      v.canvas_config_json, v.preview_file_id, v.print_file_id,
      CASE WHEN EXISTS (
        SELECT 1 FROM dbo.files AS preview_file
        WHERE preview_file.file_id = v.preview_file_id
          AND preview_file.user_id = d.user_id
          AND preview_file.purpose = 'preview'
          AND preview_file.status = 'ready'
          AND preview_file.deleted_at IS NULL
      ) AND EXISTS (
        SELECT 1 FROM dbo.files AS print_file
        WHERE print_file.file_id = v.print_file_id
          AND print_file.user_id = d.user_id
          AND print_file.purpose = 'print'
          AND print_file.status = 'ready'
          AND print_file.deleted_at IS NULL
      ) THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END AS cart_ready
    FROM dbo.designs AS d
    JOIN dbo.users AS u ON u.user_id = d.user_id
    OUTER APPLY (
      SELECT TOP (1) version_id, version_no, template_id, physical_size,
        canvas_config_json, preview_file_id, print_file_id
      FROM dbo.design_versions
      WHERE design_id = d.design_id
        AND (@version_id IS NULL OR version_id = @version_id)
      ORDER BY version_no DESC
    ) AS v
    LEFT JOIN dbo.templates AS t ON t.template_id = v.template_id
    WHERE d.design_id = @design_id AND d.user_id = @user_id;
  `);
  const design = result.recordset[0];
  if (!design || !design.version_id) return design || null;
  const sourceRows = await queryDesign((request) => {
    request.input("design_id", database.sql.Int, design.design_id);
    request.input("version_id", database.sql.Int, design.version_id);
    request.input("user_id", database.sql.Int, userId);
  }, `SELECT svf.slot_index, svf.file_id, svf.filter_name
      FROM dbo.design_version_files AS svf
      JOIN dbo.files AS f ON f.file_id = svf.file_id AND f.user_id = @user_id
      WHERE svf.design_id = @design_id AND svf.version_id = @version_id
        AND svf.user_id = @user_id AND f.purpose = 'source'
        AND f.deleted_at IS NULL
      ORDER BY svf.slot_index`);
  const config = JSON.parse(design.canvas_config_json);
  const bySlot = new Map(sourceRows.recordset.map((row) => [row.slot_index, row]));
  config.source_images = config.source_images.map((image) => {
    const row = bySlot.get(image.slot_index);
    return { ...image, file_id: row?.file_id ?? null, filter: row?.filter_name ?? image.filter };
  });
  design.canvas_config_json = JSON.stringify(config);
  return design;
}

// Liệt kê thiết kế của người dùng theo ngày tạo, kèm trạng thái sẵn sàng đưa vào giỏ.
async function listOwnedDesigns({ userId }) {
  const result = await queryDesign((request) => {
    request.input("user_id", database.sql.Int, userId);
  }, `
    SELECT
      d.design_id, d.product_id, d.combo_group_id, d.created_at,
      v.version_id, v.version_no, v.physical_size,
      CASE WHEN EXISTS (
        SELECT 1 FROM dbo.files AS preview_file
        WHERE preview_file.file_id = v.preview_file_id
          AND preview_file.user_id = d.user_id
          AND preview_file.purpose = 'preview'
          AND preview_file.status = 'ready'
          AND preview_file.deleted_at IS NULL
      ) AND EXISTS (
        SELECT 1 FROM dbo.files AS print_file
        WHERE print_file.file_id = v.print_file_id
          AND print_file.user_id = d.user_id
          AND print_file.purpose = 'print'
          AND print_file.status = 'ready'
          AND print_file.deleted_at IS NULL
      ) THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END AS cart_ready
    FROM dbo.designs AS d
    OUTER APPLY (
      SELECT TOP (1) version_id, version_no, physical_size,
        preview_file_id, print_file_id
      FROM dbo.design_versions
      WHERE design_id = d.design_id
      ORDER BY version_no DESC
    ) AS v
    WHERE d.user_id = @user_id AND v.version_id IS NOT NULL
    ORDER BY d.created_at DESC, d.design_id DESC;
  `);
  return result.recordset;
}

module.exports = {
  productExists,
  findTemplateForProduct,
  insertComboGroup,
  ownsComboGroup,
  insertDesign,
  findOwnedDesignForUpdate,
  getOwnedDesign,
  listOwnedDesigns,
};
