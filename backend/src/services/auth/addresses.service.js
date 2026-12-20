const addresses = require('../../models/auth/address.model');
const { authTransaction } = require('../../models/auth/transaction');
const { AppError } = require('../../utils/app-error');
const { bodyFields, invalid } = require('../../validators/auth/input-rules');
const { addressId, saveAddress } = require('../../validators/auth/addresses.validator');
const { resolveWard } = require('../shipping/ward.service');

// Đọc sổ địa chỉ của người dùng đã được xác thực.
async function listAddresses(command) {
  return addresses.listOwnedAddresses(command.user.id);
}

// Khóa chủ sổ trong suốt giao dịch thay đổi địa chỉ.
function forOwner(command, operation) {
  const userId = command.user.id;
  return authTransaction(async transaction => {
    await addresses.lockAddressOwner(userId, transaction);
    return operation(userId, transaction);
  });
}

function saveOwnedAddress(command, id) {
  const input = saveAddress(command.body);
  return forOwner(command, async (userId, transaction) => {
    if (id !== null) await addresses.readOwnedAddress(userId, id, transaction);
    // Tra tên phường, xã theo mã và tỉnh đã chọn thay vì tin vào tên tự nhập.
    const ward = await resolveWard({ provinceCode: input.province_code, wardCode: input.ward_code }, transaction);
    const saved = await addresses.saveOwnedAddress(userId, id, { ...input, ward: ward.ward_name }, transaction);
    if (input.is_default) await addresses.setDefaultAddress(userId, saved.address_id, transaction);
    return saved;
  });
}

async function createAddress(command) {
  return saveOwnedAddress(command, null);
}

// Cho phép chọn địa chỉ mặc định mà không cần gửi lại toàn bộ thông tin người nhận.
async function updateAddress(command) {
  const id = addressId(command.params.addressId);
  if (command.body?.is_default === true && Object.keys(command.body).length === 1) {
    return forOwner(command, async (userId, transaction) => {
      await addresses.readOwnedAddress(userId, id, transaction);
      await addresses.setDefaultAddress(userId, id, transaction);
      return { address_id: id };
    });
  }
  return saveOwnedAddress(command, id);
}

// Kiểm tra địa chỉ thay thế trước khi xóa để khách không mất lựa chọn mặc định.
async function deleteAddress(command) {
  const id = addressId(command.params.addressId);
  const body = command.body ?? {};
  bodyFields(body, ['replacement_address_id']);
  const replacement = body.replacement_address_id == null ? null : addressId(String(body.replacement_address_id));
  if (replacement === id) invalid('Chọn một địa chỉ khác để đặt làm mặc định.');
  return forOwner(command, async (userId, transaction) => {
    const current = await addresses.readOwnedAddress(userId, id, transaction);
    if (current.is_default && current.total > 1) {
      if (replacement === null) {
        throw new AppError(409, 'ADDRESS_DEFAULT_REPLACEMENT_REQUIRED', 'Vui lòng chọn địa chỉ mặc định mới.');
      }
      await addresses.readOwnedAddress(userId, replacement, transaction);
      await addresses.setDefaultAddress(userId, replacement, transaction);
    } else if (replacement !== null) {
      invalid('Địa chỉ này không cần địa chỉ mặc định thay thế.');
    }
    await addresses.deleteOwnedAddress(userId, id, transaction);
    return null;
  });
}

module.exports = { listAddresses, createAddress, updateAddress, deleteAddress };
