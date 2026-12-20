const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { orderFlags } = require('../src/services/orders/query.service');

const order = { order_id: 12, order_code: 'QA', payment_method: 'VNPAY', payment_status: 'unpaid',
  order_status: 'awaiting_payment', created_at: new Date(), items: [] };

async function detail(data) {
  const { createOrderViews } = await import('../../js/order-history/render.js');
  const { window } = new JSDOM('<main/>');
  return createOrderViews(window.document).detail({ order: { ...data, ...orderFlags(data) } });
}

test('nút Tiếp tục thanh toán chỉ hiện khi đơn còn được thanh toán', async () => {
  assert.match((await detail(order)).textContent, /Tiếp tục thanh toán/);
  for (const change of [
    { payment_status: 'paid', order_status: 'approved' },
    { order_status: 'cancelled' },
    { cancel_reason: 'Đổi ý' },
    { created_at: new Date(Date.now() - 2 * 86400000) },
  ]) {
    assert.doesNotMatch((await detail({ ...order, ...change })).textContent, /Tiếp tục thanh toán/);
  }
});

test('thành phẩm và trang kỷ niệm chỉ hiện sau khi đã thanh toán', async () => {
  const items = [{ product_id: 7, order_item_id: 4, product_name: 'Ảnh QR', design_id: 2, version_id: 3, memory_id: 9 }];
  assert.equal((await detail({ ...order, items })).querySelector('.order-file'), null);
  const paid = await detail({ ...order, items, payment_status: 'paid', order_status: 'approved' });
  assert.match(paid.textContent, /Ảnh QR/);
  assert.ok(paid.querySelector('a[href="memory-edit.html?order_item_id=4"]'));
});

// Đối chiếu tệp tải theo từng sản phẩm để tránh dùng chung một liên kết cho hai thành phần SP8.
test('SP7 tải bản có QR theo đơn, SP8 có hai file riêng', async () => {
  const { listFinalAssets } = await import('../../js/payment-result/result.js');
  const files = listFinalAssets({ ...order, items: [
    { product_id: 7, order_item_id: 4, design_id: 2, version_id: 3 },
    { product_id: 8, components: [{ component_no: 1, design_id: 1, version_id: 2 }, { component_no: 2, design_id: 3, version_id: 4 }] },
  ] });
  assert.deepEqual(files.map((file) => file.url),
    ['/api/orders/12/items/4/print', '/api/designs/1/assets/2/print', '/api/designs/3/assets/4/print']);
});

const tick = () => new Promise(resolve => setImmediate(resolve));
test('lỗi máy chủ khi kiểm tra file không được ghi là đang chuẩn bị', async t => {
  const {orderActions}=await import('../../js/order-history/actions.js');
  const dom=new JSDOM('<main/>');t.after(()=>dom.window.close());
  dom.window.fetch=async()=>({ok:false,status:500,headers:new Headers()});
  const panel=orderActions(dom.window.document,{...order,payment_status:'paid',order_status:'approved',items:[{product_id:1,order_item_id:1,product_name:'Ảnh',design_id:2,version_id:3}]});
  dom.window.document.body.append(panel);await tick();
  assert.doesNotMatch(panel.textContent,/Đang chuẩn bị/);
  assert.match(panel.textContent,/máy chủ|kiểm tra/i);
});

test('đơn đã trả tiền/hết hạn/mất quyền không bật lại nút thanh toán; lỗi mạng được thử lại', async t => {
  const {orderActions}=await import('../../js/order-history/actions.js');
  for (const [code,status,disabled] of [['ORDER_ALREADY_PAID',409,true],['PAYMENT_WINDOW_EXPIRED',409,true],['PAYMENT_UNDER_REVIEW',409,true],['ORDER_NOT_PAYABLE',409,true],['AUTH_REQUIRED',401,true],['FORBIDDEN',403,true],['NETWORK_ERROR',undefined,false]]) {
    const dom=new JSDOM('<main/>');t.after(()=>dom.window.close());let calls=0;
    const panel=orderActions(dom.window.document,{...order,can_pay:true},{requestPayUrl:async()=>{calls++;throw Object.assign(new Error(code),{code,status});}});
    dom.window.document.body.append(panel);const button=panel.querySelector('button');button.click();button.click();await tick();
    assert.equal(calls,1,code);assert.equal(button.disabled,disabled,code);
  }
});

// Phân biệt lỗi quyền truy cập với trường hợp tệp chưa sẵn sàng qua phản hồi HEAD.
test('HEAD phân biệt mất phiên, thiếu quyền, chuẩn bị file và lỗi máy chủ; thử lại đọc file mới', async t => {
  const {orderActions}=await import('../../js/order-history/actions.js');
  for (const [status,text,retryVisible] of [[401,/hết hạn/,false],[403,/không có quyền/,false],[409,/Đang chuẩn bị/,true],[500,/lỗi máy chủ/,true]]) {
    const dom=new JSDOM('<main/>');t.after(()=>dom.window.close());let calls=0;
    dom.window.fetch=async()=>({ok:++calls>1,status:calls>1?200:status,headers:new Headers(calls>1?{'content-type':'image/png'}:{})});
    const panel=orderActions(dom.window.document,{...order,payment_status:'paid',order_status:'approved',items:[{product_id:7,order_item_id:4,product_name:'QR'}]});
    dom.window.document.body.append(panel);await tick();assert.match(panel.textContent,text);
    const retry=panel.querySelector('button');assert.equal(!retry.hidden,retryVisible);
    assert.equal(panel.querySelector('a[download]'),null);
    if(retryVisible){retry.click();await tick();assert.ok(panel.querySelector('a[download][href="/api/orders/12/items/4/print"]'));assert.equal(retry.hidden,true);}
  }
});
