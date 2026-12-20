const {test}=require('node:test');
const assert=require('node:assert/strict');
const validator=require('../src/validators/orders/cancellation.validator');
test('khách hủy ngay đơn chưa thanh toán, chặn sai chủ hoặc trạng thái thanh toán',async()=>{
  const db=require('../src/models/payments/db-session.model'),payments=require('../src/models/payments/order-payment.model');
  const orders=require('../src/models/orders/order.model'),history=require('../src/models/orders/state-history.model');
  const vouchers=require('../src/services/vouchers/usage.service'),service=require('../src/services/orders/cancellation.service');
  // Thay tạm các hàm DB/model bằng bản giả (khôi phục trong finally) để kiểm tra quy tắc không cần SQL Server.
  const saved=[db.runInTransaction,payments.findOrderForPayment,orders.updateOrderStatus,history.insertOrderStateEvent,vouchers.releaseVoucherUsage];
  let order={user_id:7,order_status:'awaiting_payment',payment_method:'VNPAY',payment_status:'unpaid'},event;
  db.runInTransaction=async(_,fn)=>fn('tx');payments.findOrderForPayment=async()=>order;orders.updateOrderStatus=async()=>true;
  history.insertOrderStateEvent=async x=>{event=x;};vouchers.releaseVoucherUsage=async()=>{};
  const command={user:{id:7,role:'customer'},params:{orderId:'9'},body:{}};
  try {
    assert.equal((await service.cancelUnpaid(command)).order_status,'cancelled');assert.equal(event.actorType,'customer');
    order={...order,user_id:8};await assert.rejects(service.cancelUnpaid(command),{status:404});
    order={...order,user_id:7,payment_status:'paid'};await assert.rejects(service.cancelUnpaid(command),{status:409});
    order={...order,payment_status:'needs_review'};await assert.rejects(service.cancelUnpaid(command),{status:409});
  } finally {[db.runInTransaction,payments.findOrderForPayment,orders.updateOrderStatus,history.insertOrderStateEvent,vouchers.releaseVoucherUsage]=saved;}
});
test('yêu cầu hủy chỉ nhận mã đơn và lý do, lấy danh tính từ phiên',()=>{
  assert.deepEqual(validator.cancelOrder({user:{id:7},params:{orderId:'9'},body:{reason:' Đặt nhầm '}}),{userId:7,orderId:9,reason:'Đặt nhầm'});
  assert.throws(()=>validator.cancelOrder({user:{id:7},params:{orderId:'9'},body:{reason:' '}}));
  assert.throws(()=>validator.cancelOrder({user:{id:7},params:{orderId:'9'},body:{reason:'a',user_id:8}}));
});

test('yêu cầu hủy kiểm tra chủ đơn và trạng thái, chỉ ghi đang chờ',async()=>{
  const db=require('../src/models/payments/db-session.model'), orders=require('../src/models/payments/order-payment.model');
  const service=require('../src/services/orders/cancellation.service');
  const history = require('../src/models/orders/state-history.model');
  const saved=[db.runInTransaction,db.createRequest,orders.findOrderForPayment,history.insertOrderStateEvent];let order={user_id:7,order_status:'approved',payment_status:'paid'},sql='';
  db.runInTransaction=async(_,fn)=>fn('tx');orders.findOrderForPayment=async()=>order;
  db.createRequest=async()=>({input(){return this;},async query(value){sql=value;return {};}});
  history.insertOrderStateEvent = async event => {
    assert.equal(event.reason, 'Đặt nhầm');
    assert.equal(event.actorUserId, 7);
    return 14;
  };
  const command={user:{id:7,role:'customer'},params:{orderId:'9'},body:{reason:'Đặt nhầm'}};
  try {
    const result=await service.cancelOrder(command);assert.equal(result.cancel_request.status,'pending');
    assert.equal(result.cancel_request.request_id, 14);
    // Gửi yêu cầu chỉ ghi cancel_reason, không được đổi order_status.
    assert.match(sql,/cancel_reason=@reason/);assert.doesNotMatch(sql,/order_status\s*=/);
    order={...order,user_id:8};await assert.rejects(service.cancelOrder(command),{status:404});
    order={...order,user_id:7,order_status:'in_production'};await assert.rejects(service.cancelOrder(command),{status:409});
    order={...order,order_status:'approved',cancel_reason:'đã gửi'};await assert.rejects(service.cancelOrder(command),{status:409});
  } finally {[db.runInTransaction,db.createRequest,orders.findOrderForPayment,history.insertOrderStateEvent]=saved;}
});

test('Admin duyệt kiểm tra thanh toán, tránh giao dịch còn hiệu lực và ghi lịch sử',async()=>{
  const db=require('../src/models/payments/db-session.model'), payments=require('../src/models/payments/order-payment.model');
  const attempts=require('../src/models/payments/attempt.model'), orders=require('../src/models/orders/order.model');
  const history=require('../src/models/orders/state-history.model'), vouchers=require('../src/services/vouchers/usage.service');
  const service=require('../src/services/orders/cancellation.service');
  const saved=[db.runInTransaction,payments.findOrderForPayment,attempts.findReusablePendingAttempt,orders.updateOrderStatus,history.insertOrderStateEvent,vouchers.releaseVoucherUsage,history.findLatestCancelRequestEvent];
  let order={order_status:'approved',payment_status:'paid',cancel_reason:'Đặt nhầm'},pending=null,event;
  db.runInTransaction=async(_,fn)=>fn('tx');payments.findOrderForPayment=async()=>order;attempts.findReusablePendingAttempt=async()=>pending;
  orders.updateOrderStatus=async()=>true;history.insertOrderStateEvent=async data=>{event=data;};vouchers.releaseVoucherUsage=async()=>{};
  history.findLatestCancelRequestEvent=async()=>({history_id:14,to_status:'cancel_requested'});
  const command={user:{id:1,role:'admin'},params:{orderId:'9'},body:{request_id:14}};
  try {
    assert.equal((await service.approveCancel(command)).refund_manual,true);assert.equal(event.toStatus,'cancelled');
    pending={attempt_id:1};await assert.rejects(service.approveCancel(command),{code:'PAYMENT_ATTEMPT_PENDING'});
    pending=null;order={...order,payment_status:'needs_review'};await assert.rejects(service.approveCancel(command),{code:'PAYMENT_UNDER_REVIEW'});
    await assert.rejects(service.approveCancel({...command,user:{id:7,role:'customer'}}),{status:403});
  } finally {[db.runInTransaction,payments.findOrderForPayment,attempts.findReusablePendingAttempt,orders.updateOrderStatus,history.insertOrderStateEvent,vouchers.releaseVoucherUsage,history.findLatestCancelRequestEvent]=saved;}
});

test('API gửi và duyệt yêu cầu chỉ chấp nhận đúng vai trò',async t=>{
  const express=require('express');const app=express();app.use(express.json());
  // Header x-test-role giả lập phiên đăng nhập; không có header nghĩa là chưa đăng nhập (401).
  app.use((req,_res,next)=>{const role=req.get('x-test-role');if(role)req.user={id:1,role};next();});
  app.use('/api/orders',require('../src/routes/orders.routes'));app.use('/api/admin',require('../src/routes/admin.routes'));
  app.use((error,_req,res,_next)=>res.status(error.status||500).json({code:error.code}));
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}/api`;
  const options={method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({reason:'Đặt nhầm'})};
  assert.equal((await fetch(`${base}/orders/9/cancel`,options)).status,401);
  assert.equal((await fetch(`${base}/orders/9/cancel`,{...options,headers:{...options.headers,'x-test-role':'admin'}})).status,403);
  assert.equal((await fetch(`${base}/orders/9/cancel-unpaid`,{...options,body:'{}'})).status,401);
  assert.equal((await fetch(`${base}/orders/9/cancel-unpaid`,{...options,body:'{}',headers:{...options.headers,'x-test-role':'admin'}})).status,403);
  assert.equal((await fetch(`${base}/admin/orders/9/cancel/approve`,{...options,headers:{...options.headers,'x-test-role':'customer'}})).status,403);
  assert.equal((await fetch(`${base}/admin/orders/9/cancel/reject`,options)).status,401);
  assert.equal((await fetch(`${base}/admin/orders/9/cancel/reject`,{...options,headers:{...options.headers,'x-test-role':'customer'}})).status,403);
});

test('từ chối yêu cầu lưu lịch sử, mở đường sản xuất và chặn xử lý lặp', async t => {
  const db = require('../src/models/payments/db-session.model');
  const payment = require('../src/models/payments/order-payment.model');
  const orders = require('../src/models/orders/order.model');
  const items = require('../src/models/orders/order-item.model');
  const history = require('../src/models/orders/state-history.model');
  const state = require('../src/services/orders/state.service');
  const service = require('../src/services/orders/cancellation.service');
  const order = { user_id: 7, order_status: 'approved', payment_status: 'paid', payment_method: 'VNPAY' };
  const events = [];
  t.mock.method(db, 'runInTransaction', async (_, work) => work('tx'));
  t.mock.method(db, 'createRequest', async tx => {
    assert.equal(tx, 'tx');
    let reason;
    return {
      input(key, _type, value) { if (key === 'reason') reason = value; return this; },
      async query() { order.cancel_reason = reason; },
    };
  });
  t.mock.method(payment, 'findOrderForPayment', async ({ lock }, tx) => {
    assert.equal(lock, true);
    assert.equal(tx, 'tx');
    return { ...order };
  });
  t.mock.method(history, 'insertOrderStateEvent', async (event, tx) => {
    assert.equal(tx, 'tx');
    return events.push({ ...event, history_id: events.length + 1, to_status: event.toStatus });
  });
  t.mock.method(history, 'findLatestCancelRequestEvent', async () => events.at(-1));
  t.mock.method(items, 'findItemsOfOrder', async () => [{ product_id: 7, print_file_status: 'ready' }]);
  t.mock.method(items, 'findComponentsOfOrder', async () => []);
  t.mock.method(orders, 'updateOrderStatus', async ({ toStatus }) => { order.order_status = toStatus; return true; });
  const params = { orderId: '9' };
  const admin = { id: 1, role: 'admin' };
  const customer = { user: { id: 7, role: 'customer' }, params, body: { reason: 'Đặt nhầm' } };
  const transition = { user: admin, params, body: { status: 'in_production' } };
  const requested = await service.cancelOrder(customer);
  await assert.rejects(service.cancelOrder(customer), { code: 'CANCEL_UNAVAILABLE' });
  // Khi còn yêu cầu hủy đang chờ, Admin không chuyển đơn sang sản xuất được.
  await assert.rejects(state.transitionOrder(transition), { code: 'ORDER_CANCEL_REQUESTED' });
  const decision = { request_id: requested.cancel_request.request_id, reason: 'Đã chuẩn bị vật liệu' };
  const express = require('express');
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.user = admin; next(); });
  app.use('/api/admin', require('../src/routes/admin.routes'));
  app.use((error, _req, res, _next) => res.status(error.status || 500).json({ code: error.code }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/admin/orders/9/cancel/reject`;
  const reject = body => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  // request_id không khớp yêu cầu đang chờ phải bị chặn và không được xóa yêu cầu.
  const stale = await reject({ ...decision, request_id: 999 });
  assert.equal(stale.status, 409);
  assert.deepEqual(await stale.json(), { code: 'CANCEL_REQUEST_CHANGED' });
  assert.equal(order.cancel_reason, 'Đặt nhầm');
  const response = await reject(decision);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true, data: {
    order_id: 9, order_status: 'approved', cancel_request: { status: 'rejected', decision_reason: 'Đã chuẩn bị vật liệu' },
  } });
  assert.equal(order.cancel_reason, null);
  assert.deepEqual(events.map(({ toStatus, actorUserId, reason }) => [toStatus, actorUserId, reason]), [
    ['cancel_requested', 7, 'Đặt nhầm'], ['cancel_rejected', 1, 'Đã chuẩn bị vật liệu'],
  ]);
  // Gửi lại cùng quyết định (ví dụ bấm hai lần) bị chặn vì yêu cầu đã được xử lý; sau đó đơn
  // được chuyển sang sản xuất và khách không thể gửi yêu cầu hủy nữa.
  const duplicate = await reject(decision);
  assert.equal(duplicate.status, 409);
  assert.deepEqual(await duplicate.json(), { code: 'CANCEL_UNAVAILABLE' });
  assert.equal((await state.transitionOrder(transition)).order_status, 'in_production');
  await assert.rejects(service.cancelOrder(customer), { code: 'CANCEL_UNAVAILABLE' });
});
