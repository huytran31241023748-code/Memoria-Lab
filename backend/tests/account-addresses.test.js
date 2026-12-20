const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');

// Đối chiếu mã địa phương với danh mục trước khi lưu để tên hiển thị thống nhất với thanh toán.
test('lưu địa chỉ lấy tên từ danh mục trong giao dịch và từ chối mã xã khác tỉnh', async t => {
  const transaction = {};
  const model = require('../src/models/auth/address.model');
  const wards = require('../src/models/shipping/ward.model');
  t.mock.method(require('../src/models/auth/transaction'), 'authTransaction', operation => operation(transaction));
  t.mock.method(model, 'lockAddressOwner', async id => assert.equal(id, 42));
  t.mock.method(wards, 'findWard', async ({wardCode}, tx) => {
    assert.equal(tx, transaction);
    return {province_code:'01', ward_code:wardCode, name:'Phường Ba Đình', is_active:true};
  });
  const save = t.mock.method(model, 'saveOwnedAddress', async (id, key, input, tx) => {
    assert.equal(tx, transaction);
    assert.equal(input.ward, 'Phường Ba Đình');
    assert.equal(input.ward_code, '00004');
    return {address_id:1};
  });
  const { createAddress } = require('../src/services/auth/addresses.service');
  const user = {id:42};
  const body = {recipient_name:'Test Name',phone:'0912345678',province_code:'01',ward_code:'00004',street_address:'1 Test Street'};
  await createAddress({user,body});
  await assert.rejects(createAddress({user,body:{...body,province_code:'79'}}), {code:'WARD_PROVINCE_MISMATCH'});
  assert.equal(save.mock.callCount(),1);
});

// Kiểm tra địa chỉ đã ghép sẵn để tránh lặp lại số nhà khi đặt hàng.
test('checkout chỉ ghép số nhà và tên đường một lần', async () => {
  const { savedAddressDetail } = await import('../../js/account/addresses.js');
  const street_address = '1 Test Street';
  for (const detail of ['Floor 2', '1 Test Street, Floor 2']) {
    assert.equal(savedAddressDetail({street_address, detail}), '1 Test Street, Floor 2');
  }
  assert.equal(savedAddressDetail({street_address, detail:street_address}), street_address);
  assert.equal(savedAddressDetail({detail:street_address}), street_address);
});

// Mô phỏng sửa địa chỉ cũ và đổi tỉnh để phát hiện phường còn sót từ lựa chọn trước.
test('sửa địa chỉ cũ theo tên, đổi tỉnh xóa xã cũ và lưu mã giữ số 0 đầu', async t => {
  const { mountAccountAddresses } = await import('../../js/account/addresses.js');
  const { window } = new JSDOM(fs.readFileSync(path.resolve(__dirname, '../../account.html'), 'utf8'),
    {url:'https://memoria.test/account.html#addresses'});
  t.after(() => window.close());
  const {document} = window;
  const tick = () => new Promise(resolve => setImmediate(resolve));
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  let sent;
  const address = {address_id:1, recipient_name:'Test Name', phone:'0912345678', province_code:'79',
    street_address:'1 Test Street', detail:'1 Test Street, Floor 2', district:'Quận 1', ward:'Phường Sài Gòn'};
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const ok = data => Response.json({success:true,data});
    if (url.includes('shipping/wards')) return ok({items:[url.endsWith('79')
      ? {ward_code:'26740',name:'Phường Sài Gòn'} : {ward_code:'00004',name:'Phường Ba Đình'}]});
    if (options.method === 'PATCH') sent = JSON.parse(options.body);
    return ok({addresses:[address],provinces:[{province_code:'79',name:'TP.HCM'},{province_code:'01',name:'Hà Nội'}]});
  });
  mountAccountAddresses(document);
  document.dispatchEvent(new window.CustomEvent('memoria:account-profile',{detail:{id:1}}));
  await tick();
  document.querySelector('[data-address-edit]').click();
  await tick();
  const form = document.querySelector('[data-address-form]');
  const fields = form.elements;
  assert.equal(fields.namedItem('district'),null);
  assert.equal(fields.ward_code.value,'26740');
  assert.equal(fields.detail.value,'Floor 2');
  fields.province_code.value = '01';
  fields.province_code.dispatchEvent(new window.Event('change'));
  assert.equal(fields.ward_code.value,'');
  form.dispatchEvent(new window.Event('submit',{cancelable:true}));
  assert.equal(sent,undefined);
  await tick();
  fields.ward_code.value = '00004';
  form.requestSubmit();
  await tick();
  assert.equal(sent.ward_code,'00004');
  assert.equal(sent.province_code,'01');
  assert.equal(sent.district,undefined);
  assert.equal(sent.ward,undefined);
  document.querySelector('[data-address-add]').click();
  const [city, ward] = form.querySelectorAll('[role=combobox]');
  const type = (input, value) => {
    input.value = value;
    input.dispatchEvent(new window.Event('input', {bubbles:true}));
  };
  assert.equal(ward.disabled,true);
  type(city,'xyz');
  assert.equal(city.getAttribute('aria-invalid'),'true');
  type(city,'ha noi');
  const options = input => document.getElementById(input.getAttribute('aria-controls')).children;
  assert.equal(options(city).length,1);
  options(city)[0].click();
  await tick();
  assert.equal(fields.province_code.value,'01');
  assert.equal(ward.disabled,false);
  type(ward,'sai gon');
  assert.equal(ward.getAttribute('aria-invalid'),'true');
  type(ward,'ba dinh');
  assert.equal(ward.hasAttribute('aria-invalid'),false);
  ward.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowDown'}));
  ward.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Enter'}));
  assert.equal(fields.ward_code.value,'00004');
  assert.equal(ward.value,'Phường Ba Đình');
  city.dispatchEvent(new window.Event('focus'));
  [...options(city)].find(item => item.dataset.code === '01').click();
  assert.equal(fields.ward_code.value,'00004');
  type(city,'ha');
  await tick();
  assert.equal(fields.province_code.value,'');
  assert.equal(fields.ward_code.value,'');
  assert.equal(ward.value,'');
  assert.equal(ward.disabled,true);
  city.dispatchEvent(new window.Event('blur'));
  assert.equal(city.getAttribute('aria-invalid'),'true');
});
