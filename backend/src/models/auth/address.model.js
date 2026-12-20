const { sql, queryAuth } = require('./query');
const { AppError } = require('../../utils/app-error');

// Giới hạn kết quả theo chủ sổ địa chỉ và ưu tiên địa chỉ mặc định.
async function listOwnedAddresses(userId) {
  const result = await queryAuth(request => request.input('user_id', sql.Int, userId), `
    SELECT a.address_id, a.recipient_name, a.phone, a.province_code, p.name AS province_name,
           a.district, a.ward_code, a.ward, a.street_address, a.detail, a.is_default
    FROM dbo.addresses AS a
    LEFT JOIN dbo.provinces AS p ON p.province_code = a.province_code
    WHERE a.user_id = @user_id
    ORDER BY a.is_default DESC, a.address_id DESC;
    SELECT province_code, name FROM dbo.provinces ORDER BY name, province_code;
  `);
  return { addresses: result.recordsets[0], provinces: result.recordsets[1] };
}

// Gắn cả mã chủ sở hữu và mã địa chỉ để không thể truy cập chỉ bằng mã địa chỉ.
function bindOwner(request, userId, addressId) {
  request.input('user_id', sql.Int, userId);
  request.input('address_id', sql.Int, addressId);
}

// Khóa theo chủ sổ trong giao dịch để các lần đổi địa chỉ mặc định không chồng lên nhau.
async function lockAddressOwner(userId, transaction) {
  const result = await queryAuth(request => request.input('user_id', sql.Int, userId), `
    SELECT user_id FROM dbo.users WITH (UPDLOCK, HOLDLOCK)
    WHERE user_id = @user_id AND status = 'active';
  `, transaction);
  if (!result.recordset.length) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
}

// Đọc cả số địa chỉ còn lại để quyết định có cần chọn địa chỉ thay thế khi xóa.
async function readOwnedAddress(userId, addressId, transaction) {
  const result = await queryAuth(request => bindOwner(request, userId, addressId), `
    SELECT address_id, is_default,
      (SELECT COUNT(*) FROM dbo.addresses WHERE user_id = @user_id) AS total
    FROM dbo.addresses WHERE user_id = @user_id AND address_id = @address_id;
  `, transaction);
  const address = result.recordset[0];
  if (!address) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Không tìm thấy địa chỉ.');
  return address;
}

// Chuyển dấu mặc định giữa các địa chỉ của cùng một người dùng.
async function setDefaultAddress(userId, addressId, transaction) {
  await queryAuth(request => bindOwner(request, userId, addressId), `
    UPDATE dbo.addresses SET is_default = 0 WHERE user_id = @user_id AND is_default = 1;
    IF @address_id IS NOT NULL
      UPDATE dbo.addresses SET is_default = 1 WHERE user_id = @user_id AND address_id = @address_id;
  `, transaction);
}

// Dùng chung các tham số người nhận cho hai trường hợp tạo mới và sửa địa chỉ đã có.
async function saveOwnedAddress(userId, addressId, data, transaction) {
  const result = await queryAuth(request => {
    bindOwner(request, userId, addressId);
    request.input('recipient_name', sql.NVarChar(200), data.recipient_name);
    request.input('phone', sql.VarChar(10), data.phone);
    request.input('province_code', sql.VarChar(10), data.province_code);
    request.input('ward_code', sql.VarChar(10), data.ward_code);
    request.input('ward', sql.NVarChar(200), data.ward);
    request.input('street_address', sql.NVarChar(255), data.street_address);
    request.input('detail', sql.NVarChar(510), data.detail);
  }, `
    IF NOT EXISTS (SELECT 1 FROM dbo.provinces WHERE province_code = @province_code)
    BEGIN
      SELECT CAST(NULL AS INT) AS address_id;
      RETURN;
    END;
    IF @address_id IS NULL
      INSERT INTO dbo.addresses (user_id, recipient_name, phone, province_code, ward_code, ward, street_address, detail)
      OUTPUT INSERTED.address_id
      VALUES (@user_id, @recipient_name, @phone, @province_code, @ward_code, @ward, @street_address, @detail);
    ELSE
      UPDATE dbo.addresses
      SET recipient_name = @recipient_name, phone = @phone, province_code = @province_code,
          district = NULL, ward_code = @ward_code, ward = @ward, street_address = @street_address, detail = @detail
      OUTPUT INSERTED.address_id
      WHERE user_id = @user_id AND address_id = @address_id;
  `, transaction);
  const saved = result.recordset[0];
  if (!saved?.address_id) throw new AppError(400, 'VALIDATION_ERROR', 'Tỉnh/thành không có trong danh mục.');
  return saved;
}

// Chỉ xóa bản ghi khớp đồng thời mã địa chỉ và chủ phiên.
async function deleteOwnedAddress(userId, addressId, transaction) {
  await queryAuth(request => bindOwner(request, userId, addressId), `
    DELETE FROM dbo.addresses WHERE user_id = @user_id AND address_id = @address_id;
  `, transaction);
}

module.exports = { listOwnedAddresses, lockAddressOwner, readOwnedAddress, setDefaultAddress, saveOwnedAddress, deleteOwnedAddress };
