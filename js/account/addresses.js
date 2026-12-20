import { apiRequest } from '../core/api-client.js';
import { mountWardSelect } from '../shipping/ward-select.js';
import { selectCheckoutAddress } from '../checkout/address.js';
import { mountAddressSearch } from './address-search.js';

// Ghép tên đường với phần chi tiết nếu địa chỉ cũ chưa chứa tên đường.
export function savedAddressDetail(address) {
  const street = address.street_address || '';
  const detail = address.detail || '';
  if (!street || detail === street || detail.startsWith(street + ', ')) return detail;
  return [street, detail].filter(Boolean).join(', ');
}

// Gửi thay đổi của sổ địa chỉ qua cùng một đường dẫn gốc.
export function editAccountAddresses(suffix = '', method = 'GET', body) {
  return apiRequest('auth/addresses' + suffix, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(120000),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

// Gắn các điều khiển vào mục sổ địa chỉ của tài khoản hiện tại.
export function mountAccountAddresses(document) {
  const section = document.getElementById('addresses');
  const profile = document.getElementById('profile');
  if (!section || !profile) return;
  const view = document.defaultView;
  const find = selector => section.querySelector(selector);
  const list = find('[data-address-list]');
  const status = find('[data-address-status]');
  const retry = find('[data-address-retry]');
  const add = find('[data-address-add]');
  const dialog = find('[data-address-dialog]');
  const removeDialog = find('[data-address-delete-dialog]');
  const form = find('[data-address-form]');
  const removeForm = find('[data-address-delete-form]');
  const province = form.elements.namedItem('province_code');
  const ward = form.elements.namedItem('ward_code');
  const wards = mountWardSelect({ province, ward, status: find('#address-ward-status') });
  if (!wards) return;
  const citySearch = mountAddressSearch(province, 'tỉnh/thành phố');
  const wardSearch = mountAddressSearch(ward, 'phường/xã/đặc khu');
  // Cập nhật danh sách phường, xã theo tỉnh vừa chọn.
  province.addEventListener('change', wardSearch.sync);
  const replacement = removeForm.elements.namedItem('replacement_address_id');
  let addresses = [];
  let userId = null;
  let editId = null;
  let deleteId = null;
  let generation = 0;
  let busy = false;

  // Hiển thị kết quả thao tác ngay trong mục địa chỉ.
  function notice(message, error = false) {
    status.textContent = message;
    status.classList.toggle('account-profile-status--error', error);
  }

  function option(value, text) { return new view.Option(text, value); }

  // Ghép các phần địa chỉ có dữ liệu để tránh dấu phẩy thừa.
  function addressLine(address) {
    return [savedAddressDetail(address), address.ward, address.province_name || address.province_code]
      .filter(Boolean).join(', ');
  }

  // Dùng chung biểu mẫu thêm và sửa, khôi phục địa phương theo dữ liệu đã lưu.
  async function fillDialog(address) {
    editId = address?.address_id ?? null;
    form.reset();
    for (const field of ['recipient_name', 'phone', 'province_code', 'street_address', 'detail']) {
      form.elements.namedItem(field).value = address?.[field] ?? '';
    }
    if (address && !address.street_address && address.detail?.length <= 255) {
      form.elements.street_address.value = address.detail;
      form.elements.detail.value = '';
    } else if (address?.street_address) {
      const detail = form.elements.namedItem('detail');
      if (address.detail === address.street_address) detail.value = '';
      else if (address.detail?.startsWith(address.street_address + ', ')) {
        detail.value = address.detail.slice(address.street_address.length + 2);
      }
    }
    const defaultBox = form.elements.namedItem('is_default');
    defaultBox.checked = Boolean(address?.is_default);
    defaultBox.disabled = Boolean(address?.is_default);
    find('#address-form-title').textContent = address ? 'Sửa địa chỉ' : 'Thêm địa chỉ';
    showFormError(form, '');
    dialog.showModal();
    province.dispatchEvent(new view.Event('change'));
    if (address && !province.value) citySearch.warn('Tỉnh/thành phố đã lưu không còn trong danh sách. Vui lòng chọn lại.');
    const loading = wards.ready;
    if (!address || !await loading || loading !== wards.ready || !dialog.open) return;
    const found = address.ward_code ? await wards.select(address.ward_code) : await wards.selectByName(address.ward);
    if (!found && loading === wards.ready) wardSearch.warn('Phường/xã đã lưu không có trong danh sách của tỉnh này. Vui lòng chọn lại.');
  }

  // Khi xóa địa chỉ mặc định, chuẩn bị danh sách địa chỉ thay thế.
  function confirmDelete(address) {
    deleteId = address.address_id;
    const others = addresses.filter(item => item.address_id !== deleteId);
    const needsReplacement = address.is_default && others.length > 0;
    replacement.closest('label').hidden = !needsReplacement;
    replacement.required = needsReplacement;
    replacement.disabled = !needsReplacement;
    replacement.replaceChildren(option('', 'Chọn địa chỉ mặc định mới'));
    if (needsReplacement) {
      for (const item of others) replacement.append(option(item.address_id, item.recipient_name + ' · ' + addressLine(item)));
    }
    find('[data-address-delete-name]').textContent = 'Xóa địa chỉ của ' + address.recipient_name + ' tại ' + addressLine(address) + '?';
    showFormError(removeForm, '');
    removeDialog.showModal();
  }

  // Tạo từng thẻ từ mẫu và gắn thao tác với đúng mã địa chỉ.
  function render() {
    list.replaceChildren();
    for (const address of addresses) {
      const card = find('[data-address-template]').content.cloneNode(true);
      const part = selector => card.querySelector(selector);
      part('[data-address-name]').textContent = address.recipient_name;
      part('[data-address-phone]').textContent = address.phone;
      part('[data-address-detail]').textContent = addressLine(address);
      part('[data-address-default]').hidden = !address.is_default;
      const markDefault = part('[data-address-set-default]');
      markDefault.hidden = address.is_default;
      markDefault.addEventListener('click', () => mutate(null, '/' + address.address_id, 'PATCH', { is_default: true }, 'Đã đổi địa chỉ mặc định.'));
      part('[data-address-edit]').addEventListener('click', () => fillDialog(address));
      part('[data-address-delete]').addEventListener('click', () => confirmDelete(address));
      list.append(card);
    }
  }

  // Tải lại danh sách và xử lý trường hợp không đọc được sổ địa chỉ.
  async function load(message) {
    const version = ++generation;
    retry.hidden = true;
    add.disabled = true;
    notice('Đang tải sổ địa chỉ…');
    try {
      const result = await editAccountAddresses();
      if (version !== generation) return;
      addresses = result.data.addresses;
      province.replaceChildren(option('', 'Chọn tỉnh/thành'),
        ...result.data.provinces.map(item => option(item.province_code, item.name)));
      render();
      add.disabled = result.data.provinces.length === 0;
      notice(message || (addresses.length ? '' : 'Bạn chưa có địa chỉ nào.'));
    } catch {
      if (version !== generation) return;
      retry.hidden = false;
      notice('Chưa thể tải sổ địa chỉ. Vui lòng thử lại.', true);
    }
  }

  // Đưa lỗi về hộp thoại đang mở để người dùng có thể sửa và gửi lại.
  function showFormError(target, message) {
    if (!target) return;
    const error = target.querySelector('[data-address-form-error]');
    error.textContent = message;
    error.hidden = !message;
  }

  // Khóa các điều khiển trong lúc cập nhật để tránh gửi cùng thao tác hai lần.
  async function mutate(target, suffix, method, body, message) {
    if (!userId || busy) return;
    busy = true;
    let reloadWards = false;
    const version = generation;
    const controls = (target || section).querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)');
    for (const control of controls) control.disabled = true;
    showFormError(target, '');
    try {
      await editAccountAddresses(suffix, method, body);
      if (version !== generation) return;
      target?.closest('dialog').close();
      await load(message);
    } catch (error) {
      if (version !== generation) return;
      const message = error.status >= 400 && error.status < 500 ? error.message : 'Chưa thể cập nhật sổ địa chỉ. Vui lòng thử lại.';
      reloadWards = target === form && ['WARD_NOT_FOUND', 'WARD_PROVINCE_MISMATCH'].includes(error.code);
      if (target) showFormError(target, message);
      else notice(message, true);
    } finally {
      for (const control of controls) if (control !== add) control.disabled = false;
      if (!target && version === generation) add.disabled = province.options.length <= 1;
      busy = false;
      if (reloadWards) wards.reload();
    }
  }

  // Đồng bộ mục đang hiển thị với đường dẫn trang tài khoản.
  function showSection() {
    const hash = view.location.hash;
    const current = hash === '#orders' || hash.startsWith('#orders/') ? '#orders'
      : ['#addresses', '#password', '#designs', '#wishlist'].includes(hash) ? hash : '#profile';
    const active = current === '#addresses';
    profile.hidden = current !== '#profile';
    section.hidden = !active;
    document.getElementById('password').hidden = current !== '#password';
    const designs = document.getElementById('designs');
    if (designs) {
      designs.hidden = current !== '#designs';
      designs.closest('.account-layout').dataset.activeSection = current.slice(1);
    }
    const orders = document.getElementById('orders');
    if (orders) orders.hidden = current !== '#orders';
    const wishlist = document.getElementById('wishlist');
    if (wishlist) wishlist.hidden = current !== '#wishlist';
    for (const link of document.querySelectorAll('.account-section-link')) {
      if (link.hash === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (active && userId) load();
  }

  // Khi phiên thay đổi, tách dữ liệu của chủ sổ địa chỉ trước khỏi lần tải mới.
  document.addEventListener('memoria:account-profile', event => {
    const nextId = event.detail?.id ?? null;
    if (userId === nextId) return;
    userId = nextId;
    generation++;
    if (dialog.open) dialog.close();
    if (removeDialog.open) removeDialog.close();
    addresses = [];
    list.replaceChildren();
    showSection();
  });
  view.addEventListener('hashchange', showSection);
  showSection();
  retry.addEventListener('click', () => load());
  add.addEventListener('click', () => fillDialog(null));
  form.addEventListener('input', () => showFormError(form, ''));
  ward.addEventListener('change', () => {
    if (ward.value) wards.hint('');
    showFormError(form, '');
  });
  for (const button of section.querySelectorAll('[data-dialog-cancel]')) {
    button.addEventListener('click', () => button.closest('dialog').close());
  }
  for (const modal of [dialog, removeDialog]) {
    modal.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  }
  // Kiểm tra lựa chọn địa phương trước khi gửi dữ liệu thêm hoặc sửa.
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!citySearch.validate() || !wardSearch.validate()) return;
    if (wards.error()) return showFormError(form, wards.error());
    const { is_default: requestedDefault, ...body } = Object.fromEntries(new view.FormData(form));
    const checked = selectCheckoutAddress({
      recipient_name: body.recipient_name, recipient_phone: body.phone, province_code: body.province_code,
      ward_code: body.ward_code, address_detail: savedAddressDetail({street_address:body.street_address.trim(),detail:body.detail.trim()}),
    });
    const error = Object.values(checked.errors)[0];
    if (error) return showFormError(form, error);
    body.phone = checked.body.recipient_phone;
    if (requestedDefault) body.is_default = true;
    mutate(form, editId === null ? '' : '/' + editId, editId === null ? 'POST' : 'PATCH', body, 'Đã lưu địa chỉ.');
  });
  // Gửi yêu cầu xóa kèm lựa chọn thay thế nếu cần.
  removeForm.addEventListener('submit', event => {
    event.preventDefault();
    const body = replacement.disabled ? {} : { replacement_address_id: replacement.value };
    mutate(removeForm, '/' + deleteId, 'DELETE', body, 'Đã xóa địa chỉ.');
  });
}
