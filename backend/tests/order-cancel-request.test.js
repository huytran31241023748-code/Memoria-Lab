const {test}=require('node:test');
const assert=require('node:assert/strict');
const validator=require('../src/validators/orders/cancellation.validator');
test('khách hủy ngay đơn chưa thanh toán, chặn sai chủ hoặc trạng thái thanh toán',async()=>{
  const db=require('../src/models/payments/db-session.model'),payments=require('../src/models/payments/order-payment.model');
  const orders=require('../src/models/orders/order.model'),history=require('../src/models/orders/state-history.model');
  const vouchers=require('../src/services/vouchers/usage.service'),service=require('../src/services/orders/cancellation.service');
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
  const saved=[db.runInTransaction,db.createRequest,orders.findOrderForPayment];let order={user_id:7,order_status:'approved',payment_status:'paid'},sql='';
  db.runInTransaction=async(_,fn)=>fn('tx');orders.findOrderForPayment=async()=>order;
  db.createRequest=async()=>({input(){return this;},async query(value){sql=value;return {};}});
  const command={user:{id:7,role:'customer'},params:{orderId:'9'},body:{reason:'Đặt nhầm'}};
  try {
    const result=await service.cancelOrder(command);assert.equal(result.cancel_request.status,'pending');
    assert.match(sql,/cancel_reason=@reason/);assert.doesNotMatch(sql,/order_status\s*=/);
    order={...order,user_id:8};await assert.rejects(service.cancelOrder(command),{status:404});
    order={...order,user_id:7,order_status:'in_production'};await assert.rejects(service.cancelOrder(command),{status:409});
    order={...order,order_status:'approved',cancel_reason:'đã gửi'};await assert.rejects(service.cancelOrder(command),{status:409});
  } finally {[db.runInTransaction,db.createRequest,orders.findOrderForPayment]=saved;}
});

test('Admin duyệt kiểm tra thanh toán, tránh giao dịch còn hiệu lực và ghi lịch sử',async()=>{
  const db=require('../src/models/payments/db-session.model'), payments=require('../src/models/payments/order-payment.model');
  const attempts=require('../src/models/payments/attempt.model'), orders=require('../src/models/orders/order.model');
  const history=require('../src/models/orders/state-history.model'), vouchers=require('../src/services/vouchers/usage.service');
  const service=require('../src/services/orders/cancellation.service');
  const saved=[db.runInTransaction,payments.findOrderForPayment,attempts.findReusablePendingAttempt,orders.updateOrderStatus,history.insertOrderStateEvent,vouchers.releaseVoucherUsage];
  let order={order_status:'approved',payment_status:'paid',cancel_reason:'Đặt nhầm'},pending=null,event;
  db.runInTransaction=async(_,fn)=>fn('tx');payments.findOrderForPayment=async()=>order;attempts.findReusablePendingAttempt=async()=>pending;
  orders.updateOrderStatus=async()=>true;history.insertOrderStateEvent=async data=>{event=data;};vouchers.releaseVoucherUsage=async()=>{};
  const command={user:{id:1,role:'admin'},params:{orderId:'9'}};
  try {
    assert.equal((await service.approveCancel(command)).refund_manual,true);assert.equal(event.toStatus,'cancelled');
    pending={attempt_id:1};await assert.rejects(service.approveCancel(command),{code:'PAYMENT_ATTEMPT_PENDING'});
    pending=null;order={...order,payment_status:'needs_review'};await assert.rejects(service.approveCancel(command),{code:'PAYMENT_UNDER_REVIEW'});
    await assert.rejects(service.approveCancel({...command,user:{id:7,role:'customer'}}),{status:403});
  } finally {[db.runInTransaction,payments.findOrderForPayment,attempts.findReusablePendingAttempt,orders.updateOrderStatus,history.insertOrderStateEvent,vouchers.releaseVoucherUsage]=saved;}
});

test('API gửi và duyệt yêu cầu chỉ chấp nhận đúng vai trò',async t=>{
  const express=require('express');const app=express();app.use(express.json());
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
});
