const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {readFileSync} = require('node:fs');
const {JSDOM} = require('jsdom');
const root = resolve(__dirname, '../..');
const moduleUrl = file => pathToFileURL(resolve(root, 'js/order-history', file)).href;

test('đơn chờ thanh toán hiện hai nút và chỉ hủy sau khi xác nhận',async t=>{
  const {createOrderViews}=await import(moduleUrl('render.js'));
  const dom=new JSDOM('<main></main>');t.after(()=>dom.window.close());let sent;
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  dom.window.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new dom.window.Event('close'));};
  const views=createOrderViews(dom.window.document,()=>{},{onCancelUnpaid:async order=>{sent={id:order.order_id};},onPay:async()=>{}});
  const root=dom.window.document.querySelector('main');root.append(views.detail({order:{order_id:9,order_code:'M9',order_status:'awaiting_payment',payment_method:'VNPAY',payment_status:'unpaid',can_pay:true,can_request_cancel:true,items:[]}}));
  assert.equal([...root.querySelectorAll('button')].filter(b=>b.textContent==='Tiếp tục thanh toán').length, 1);
  [...root.querySelectorAll('button')].find(b=>b.textContent==='Hủy thanh toán').click();
  assert.equal(sent,undefined);let popup=dom.window.document.querySelector('dialog[open]');assert.ok(popup);
  [...popup.querySelectorAll('button')].find(b=>b.textContent==='Không').click();await new Promise(resolve=>setImmediate(resolve));assert.equal(sent,undefined);
  [...root.querySelectorAll('button')].find(b=>b.textContent==='Hủy thanh toán').click();popup=dom.window.document.querySelector('dialog[open]');
  [...popup.querySelectorAll('button')].find(b=>b.textContent==='Có').click();await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(sent,{id:9});
});

test('thanh toán lại dùng đúng đơn; yêu cầu hủy đang chờ không hiện nút thao tác',async t=>{
  const {createOrderViews}=await import(moduleUrl('render.js'));
  const dom=new JSDOM('<main></main>');t.after(()=>dom.window.close());let selected;
  const views=createOrderViews(dom.window.document,()=>{},{requestPayUrl:async id=>{selected=id;throw new Error('Thử lại');}});
  const root=dom.window.document.querySelector('main');
  const order={order_id:9,order_code:'M9',order_status:'awaiting_payment',payment_method:'VNPAY',payment_status:'unpaid',can_pay:true,can_request_cancel:true,items:[]};
  root.append(views.detail({order}));[...root.querySelectorAll('button')].find(button=>button.textContent==='Tiếp tục thanh toán').click();
  await new Promise(resolve=>setImmediate(resolve));assert.equal(selected,9);
  root.replaceChildren(views.detail({order:{...order,can_pay:false,can_request_cancel:false,cancel_request:{status:'pending'}}}));
  assert.match(root.textContent,/chờ cửa hàng xử lý/);assert.doesNotMatch(root.textContent,/Tiếp tục thanh toán|Hủy thanh toán/);
});

// Giả lập phản hồi chậm để kiểm tra hộp thoại không cho gửi yêu cầu hủy lần thứ hai.
test('popup chặn Escape và gửi lặp khi đang gọi API, mở lại thao tác khi lỗi', async t => {
  const { createOrderViews } = await import(moduleUrl('render.js'));
  const dom = new JSDOM('<main/>');
  t.after(() => dom.window.close());
  const { document, Event, HTMLDialogElement } = dom.window;
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  let calls = 0;
  let fail;
  let finish;
  const views = createOrderViews(document, undefined, {
    onCancel: (_order, reason) => {
      assert.equal(reason, 'Đặt nhầm');
      calls++;
      return new Promise((resolve, reject) => { finish = resolve; fail = reject; });
    },
  });
  const root = document.querySelector('main');
  root.append(views.detail({ order: {
    order_id: 9, order_status: 'approved', payment_status: 'paid', can_request_cancel: true, items: [],
  } }));
  const button = (container, label) => [...container.querySelectorAll('button')].find(item => item.textContent === label);
  button(root, 'Hủy yêu cầu đặt in').click();
  const dialog = document.querySelector('dialog[open]');
  dialog.querySelector('textarea').value = 'Đặt nhầm';
  const submit = button(dialog, 'Có');
  submit.click();
  submit.dispatchEvent(new Event('click'));
  assert.equal(calls, 1);
  assert.equal(dialog.dispatchEvent(new Event('cancel', { cancelable: true })), false);
  assert.equal(dialog.open, true);
  fail(new Error('Chưa gửi được'));
  await new Promise(resolve => setImmediate(resolve));
  assert.match(dialog.textContent, /Chưa gửi được/);
  assert.equal(submit.disabled, false);
  assert.equal(dialog.dispatchEvent(new Event('cancel', { cancelable: true })), true);
  submit.click();
  assert.equal(calls, 2);
  root.replaceChildren();
  finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector('dialog'), null);
});

// Đọc lại đơn sau khi hủy để đối chiếu trạng thái trên giao diện với dữ liệu máy chủ.
test('hủy đơn tại trang tài khoản đọc lại API và hiển thị trạng thái đã hủy', async t => {
  const { mountAccountOrders } = await import(moduleUrl('account.js'));
  const dom = new JSDOM(readFileSync(resolve(root, 'account.html'), 'utf8'), {
    url: 'https://memoria.test/account.html#orders/9',
  });
  t.after(() => dom.window.close());
  const { document, HTMLDialogElement } = dom.window;
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  let cancelled = false;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options.method || 'GET']);
    if (url.endsWith('/cancel-unpaid')) cancelled = true;
    if (url.endsWith('/orders/9') || url.endsWith('/cancel-unpaid')) return Response.json({ success: true, data: {
      order_id: 9, order_status: cancelled ? 'cancelled' : 'awaiting_payment', payment_status: 'unpaid',
      payment_method: 'VNPAY', can_pay: !cancelled, can_request_cancel: !cancelled, items: [],
    } });
    return Response.json({ success: true, data: { reviews: [] } });
  });
  mountAccountOrders(document);
  document.dispatchEvent(new dom.window.CustomEvent('memoria:account-profile', { detail: { id: 7 } }));
  const tick = () => new Promise(resolve => setImmediate(resolve));
  await tick();
  const detail = document.querySelector('[data-orders-detail]');
  [...detail.querySelectorAll('button')].find(button => button.textContent === 'Hủy thanh toán').click();
  [...document.querySelector('dialog[open]').querySelectorAll('button')].find(button => button.textContent === 'Có').click();
  await tick();
  assert.deepEqual(calls.filter(([url]) => url.includes('/orders/9') && !url.includes('/reviews/'))
    .map(([url, method]) => [url, method]), [
    ['/api/orders/9', 'GET'], ['/api/orders/9/cancel-unpaid', 'POST'], ['/api/orders/9', 'GET'],
  ]);
  assert.match(detail.textContent, /Đã hủy/);
  assert.doesNotMatch(detail.textContent, /Hủy thanh toán|Tiếp tục thanh toán/);
});

test('đang giao theo vận chuyển, delivered không tự đổi completed, đã hủy được ưu tiên', async () => {
  const { orderStage } = await import(moduleUrl('presentation.js'));
  assert.equal(orderStage({order_status:'approved'}, null).key, 'approved');
  assert.equal(orderStage({order_status:'in_production'}, {status:'shipping'}).key, 'handed_over');
  assert.equal(orderStage({order_status:'in_production'}, {status:'delivered'}).key, 'in_production');
  assert.equal(orderStage({order_status:'completed'}, {status:'delivered'}).key, 'completed');
  assert.equal(orderStage({order_status:'cancelled'}, {status:'shipping'}).key, 'cancelled');
});

test('thẻ đơn hoàn thành hiển thị nhắc đánh giá và nút xem khi đã có đánh giá', async t => {
  const {createOrderViews}=await import(moduleUrl('render.js'));
  const dom=new JSDOM('<main></main>'); t.after(()=>dom.window.close());
  let selected=null;
  const views=createOrderViews(dom.window.document,(_order,item)=>{selected=item;});
  const item={order_item_id:1,product_id:2,product_name:'Thiệp',unit_price:10,line_total:10,quantity:1};
  const order={order_id:1,order_code:'ML-1',order_status:'completed',items:[item]};
  const card=views.card({order});
  assert.match(card.textContent,/Đơn hàng đã hoàn thành/);
  const action=card.querySelector('[data-card-review]');
  assert.match(action.textContent,/Đánh giá/); action.click(); assert.equal(selected,item);
  item.review_id=7; item.review={review_id:7,rating:5,comment:'Tốt'};
  const reviewed=views.card({order});
  assert.match(reviewed.textContent,/Đã đánh giá/);
  assert.match(reviewed.querySelector('[data-card-review]').textContent,/Xem đánh giá/);
  const unavailable=views.card({order:{...order,reviewUnavailable:true}});
  assert.equal(unavailable.querySelector('[data-card-review]'),null);
});

test('đơn nhiều sản phẩm được lọc đã đánh giá khi có ít nhất một đánh giá', async () => {
  const {orderHasReview}=await import(moduleUrl('presentation.js'));
  const order={order_status:'completed',items:[{review_id:7},{review_id:null}]};
  assert.equal(orderHasReview(order),true);
  assert.equal(orderHasReview({...order,reviewUnavailable:true}),false);
  assert.equal(orderHasReview({...order,items:[{review_id:null}]}),false);
});

test('tiến trình giữ icon từng bước; nút đánh giá chỉ hoạt động khi đơn hoàn thành', async t => {
  const {createOrderViews} = await import(moduleUrl('render.js'));
  const dom = new JSDOM('<main></main>',{url:'https://memoria.test/account.html'});
  t.after(()=>dom.window.close());
  let opened = null;
  const views=createOrderViews(dom.window.document, (_order,item)=>{opened=item;});
  const item={order_item_id:7,product_id:2,product_name:'Thiệp',quantity:1,unit_price:10,line_total:10};
  const order={order_id:1,order_code:'ML-1',order_status:'in_production',items:[item]};
  const main=dom.window.document.querySelector('main');
  main.append(views.detail({order,shipment:{status:'shipping'}}));
  const steps=main.querySelectorAll('.order-progress li');
  assert.equal(steps.length,5);
  assert.notEqual(steps[0].querySelector('path').getAttribute('d'),steps[1].querySelector('path').getAttribute('d'));
  assert.equal(main.querySelector('[data-order-review]').disabled,true);
  main.replaceChildren(views.detail({order:{...order,order_status:'completed'},shipment:{status:'delivered'}}));
  const button=main.querySelector('[data-order-review]');
  assert.equal(button.disabled,false);
  button.click();
  assert.equal(opened,item);
});

test('danh sách mở đúng chi tiết, thanh toán và đánh giá hiển thị riêng, phiên mất xóa dữ liệu', async t => {
  const { mountAccountOrders } = await import(moduleUrl('account.js'));
  const dom = new JSDOM(readFileSync(resolve(root, 'account.html'),'utf8'), {url:'https://memoria.test/account.html#orders'});
  t.after(() => dom.window.close());
  const document = dom.window.document;
  const order = {order_id:1,order_code:'ML-1',order_status:'completed',payment_status:'paid',payment_method:'VNPAY',grand_total:100000,subtotal:90000,shipping_fee:10000,discount_total:0,items:[
    {order_item_id:10,product_id:1,product_name:'<script>bad</script>',quantity:1,unit_price:90000,line_total:90000,has_review:true}
  ]};
  t.mock.method(globalThis,'fetch',async url => {
    if(url==='/api/orders')return Response.json({success:true,data:{orders:[order]}});
    if(url==='/api/orders/1')return Response.json({success:true,data:order});
    if(url==='/api/shipping/1')return Response.json({success:true,data:{status:'delivered'}});
    throw new Error(url);
  });
  mountAccountOrders(document);
  document.dispatchEvent(new dom.window.CustomEvent('memoria:account-profile',{detail:{id:1}}));
  const tick=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setImmediate(r));};
  await tick();
  assert.equal(document.querySelector('[data-orders-list] a[href="#orders/1"]').textContent,'Xem chi tiết');
  dom.window.location.hash='#orders/1';
  await tick();
  assert.match(document.querySelector('[data-orders-detail]').textContent,/Đã thanh toán/);
  assert.match(document.querySelector('[data-orders-detail]').textContent,/Đã đánh giá/);
  assert.equal(document.querySelector('[data-orders-detail] script'),null);
  assert.equal(document.querySelector('[data-orders-detail] a[href^="review.html"]'),null);
  document.dispatchEvent(new dom.window.CustomEvent('memoria:account-profile',{detail:null}));
  assert.equal(document.querySelector('[data-orders-detail]').textContent,'');
});

test('lỗi vận chuyển giữ chi tiết và không trả completed giả', async () => {
  const { loadOrderDetail } = await import(moduleUrl('detail.js'));
  const request = async resource => {
    if(resource === 'orders/2') return {success:true,data:{order_id:2,order_status:'in_production',items:[]}};
    throw Object.assign(new Error('SQL PRIVATE'), {status:503});
  };
  const result = await loadOrderDetail({orderId:2,request});
  assert.equal(result.shippingUnavailable,true);
  assert.equal(result.order.order_status,'in_production');
  await assert.rejects(loadOrderDetail({orderId:3,request}), /SQL PRIVATE/);
});

// Cho phản hồi của phiên cũ đến muộn để kiểm tra dữ liệu không xuất hiện trên tài khoản mới.
test('kết quả phiên cũ đến muộn không ghi đơn lên tài khoản mới, list lỗi và rỗng có phản hồi', async t => {
  const {mountAccountOrders} = await import(moduleUrl('account.js'));
  const dom=new JSDOM(readFileSync(resolve(root,'account.html'),'utf8'),{url:'https://memoria.test/account.html#orders'});
  t.after(()=>dom.window.close());
  const document=dom.window.document;
  let pending;
  let calls=0;
  const fetch=t.mock.method(globalThis,'fetch',()=> {
    if(++calls===1) return new Promise(resolve=>{pending=resolve;});
    return Response.json({success:true,data:{orders:[]}});
  });
  mountAccountOrders(document);
  const session=id=>document.dispatchEvent(new dom.window.CustomEvent('memoria:account-profile',{detail:{id}}));
  session(1);
  session(2);
  await new Promise(r=>setImmediate(r));
  pending(Response.json({success:true,data:{orders:[{order_id:10,order_code:'SECRET'}]}}));
  await new Promise(r=>setImmediate(r));
  assert.equal(document.querySelector('[data-orders-list]').textContent,'');
  assert.match(document.querySelector('[data-orders-status]').textContent,/chưa có đơn/);
  fetch.mock.mockImplementation(async()=>Response.json({error:{message:'SQL PRIVATE'}},{status:503}));
  session(3);
  await new Promise(r=>setImmediate(r));
  assert.equal(document.querySelector('[data-orders-retry]').hidden,false);
  assert.doesNotMatch(document.querySelector('#orders').textContent,/SQL PRIVATE|SECRET/);
});
