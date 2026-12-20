const {test} = require('node:test');
const assert = require('node:assert/strict');
const validator = require('../src/validators/orders/state.validator');
test('chỉ Admin gửi trạng thái hợp lệ và mã đơn hợp lệ', () => {
  assert.deepEqual(validator.transitionOrder({user:{id:1,role:'admin'},params:{orderId:'9'},body:{status:'in_production'}}), {actorUserId:1,orderId:9,toStatus:'in_production'});
  assert.throws(()=>validator.transitionOrder({user:{id:2,role:'customer'},params:{orderId:'9'},body:{status:'completed'}}));
  assert.throws(()=>validator.transitionOrder({user:{id:1,role:'admin'},params:{orderId:'9'},body:{status:'paid'}}));
});

// Kiểm tra điều kiện sẵn sàng của bản in QR trên đúng dòng SP7 trong đơn nhiều sản phẩm.
test('SP7 cần bản in QR sẵn sàng của dòng đơn, kể cả khi mua chung sản phẩm khác', async () => {
  const db=require('../src/models/payments/db-session.model'), orders=require('../src/models/payments/order-payment.model');
  const items=require('../src/models/orders/order-item.model'), check=require('../src/services/cart/line-check.service');
  const orderModel=require('../src/models/orders/order.model'), history=require('../src/models/orders/state-history.model');
  const service=require('../src/services/orders/state.service');
  const originals=[db.runInTransaction,orders.findOrderForPayment,items.findItemsOfOrder,items.findComponentsOfOrder,check.requireReadyDesign,orderModel.updateOrderStatus,history.insertOrderStateEvent];
  const regular = { order_item_id: 1, product_id: 1, design_id: 3, version_id: 4 };
  const qr = { order_item_id: 2, product_id: 7, memory_id: null, print_file_status: 'ready' };
  let lines = [regular], checked = 0;
  db.runInTransaction=async(_,fn)=>fn('tx'); orders.findOrderForPayment=async()=>({user_id:7,order_status:'approved',payment_method:'VNPAY',payment_status:'paid'});
  items.findItemsOfOrder=async()=>lines;items.findComponentsOfOrder=async()=>[];
  check.requireReadyDesign=async()=>{checked++;};orderModel.updateOrderStatus=async()=>true;history.insertOrderStateEvent=async()=>{};
  const command={user:{id:1,role:'admin'},params:{orderId:'9'},body:{status:'in_production'}};
  try {
    await service.transitionOrder(command); assert.equal(checked,1);
    lines = [qr];
    assert.equal((await service.transitionOrder(command)).order_status, 'in_production');
    assert.equal(checked, 1, 'SP7 không kiểm tra file thiết kế gốc');
    lines = [regular, qr];
    assert.equal((await service.transitionOrder(command)).order_status, 'in_production');
    assert.equal(checked, 2);
    for (const status of ['pending', 'processing', 'failed', 'unavailable']) {
      lines = [regular, { ...qr, print_file_status: status }];
      await assert.rejects(service.transitionOrder(command), { code: 'DESIGN_QR_PRINT_NOT_READY' });
    }
  } finally {[db.runInTransaction,orders.findOrderForPayment,items.findItemsOfOrder,items.findComponentsOfOrder,check.requireReadyDesign,orderModel.updateOrderStatus,history.insertOrderStateEvent]=originals;}
});

test('route từ chối khách chưa đăng nhập và Customer', async t => {
  const express=require('express');const app=express();app.use(express.json());
  app.use((req,_res,next)=>{const role=req.get('x-test-role');if(role)req.user={id:1,role};next();});
  app.use('/api/admin',require('../src/routes/admin.routes'));
  app.use((error,_req,res,_next)=>res.status(error.status||500).json({code:error.code}));
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>server.close());
  const url=`http://127.0.0.1:${server.address().port}/api/admin/orders/9/status`;
  const options={method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({status:'completed'})};
  assert.equal((await fetch(url,options)).status,401);
  assert.equal((await fetch(url,{...options,headers:{...options.headers,'x-test-role':'customer'}})).status,403);
  const image = url.replace('/orders/9/status', '/reviews/images/7');
  assert.equal((await fetch(image)).status, 401);
  assert.equal((await fetch(image, { headers: { 'x-test-role': 'customer' } })).status, 403);
  const reviewModel = require('../src/models/reviews/review.model');
  const storage = require('../src/services/uploads/r2-storage.service');
  t.mock.method(reviewModel, 'findAdminReviewImage', async ({ fileId }) => {
    assert.equal(fileId, 7);
    return { storage_key: 'fixture-image', mime_type: 'image/png' };
  });
  t.mock.method(storage, 'readObject', async () => Buffer.from('fixture'));
  const permitted = await fetch(image, { headers: { 'x-test-role': 'admin' } });
  assert.equal(permitted.status, 200);
  assert.equal(permitted.headers.get('content-type'), 'image/png');
});

// Kiểm tra việc cập nhật đơn và ghi lịch sử trong cùng giao dịch.
test('kiểm tra thanh toán, thứ tự, vận chuyển và ghi lịch sử trong giao dịch', async () => {
  const db=require('../src/models/payments/db-session.model');
  const orders=require('../src/models/payments/order-payment.model');
  const shipment=require('../src/models/shipping/shipment.model');
  const orderModel=require('../src/models/orders/order.model');
  const history=require('../src/models/orders/state-history.model');
  const service=require('../src/services/orders/state.service');
  const originals=[db.runInTransaction,orders.findOrderForPayment,shipment.findShipment,orderModel.updateOrderStatus,history.insertOrderStateEvent];
  let order={order_status:'in_production',payment_method:'VNPAY',payment_status:'paid'}, shipping={status:'shipping'}, event;
  db.runInTransaction=async(_,fn)=>fn('tx'); orders.findOrderForPayment=async()=>order; shipment.findShipment=async()=>shipping;
  orderModel.updateOrderStatus=async()=>true; history.insertOrderStateEvent=async data=>{event=data;};
  const input={user:{id:1,role:'admin'},params:{orderId:'9'},body:{status:'handed_over'}};
  try {
    assert.deepEqual(await service.transitionOrder(input),{order_id:9,order_status:'handed_over'});
    assert.equal(event.actorUserId,1); assert.equal(event.fromStatus,'in_production');
    shipping={status:'ready_to_ship'}; await assert.rejects(service.transitionOrder(input),{code:'SHIPMENT_NOT_READY'});
    shipping={status:'shipping'}; order={...order,payment_status:'unpaid'}; await assert.rejects(service.transitionOrder(input),{code:'ORDER_NOT_PAID'});
    order={...order,payment_status:'paid',order_status:'approved'}; await assert.rejects(service.transitionOrder(input),{code:'ORDER_TRANSITION_INVALID'});
    order={...order,order_status:'in_production',cancel_reason:'Chờ xử lý'}; await assert.rejects(service.transitionOrder(input),{code:'ORDER_CANCEL_REQUESTED'});
  } finally {[db.runInTransaction,orders.findOrderForPayment,shipment.findShipment,orderModel.updateOrderStatus,history.insertOrderStateEvent]=originals;}
});

test('sau khi Admin đổi, API chi tiết Customer đọc trạng thái mới của cùng đơn', async () => {
  const db=require('../src/models/payments/db-session.model'), payment=require('../src/models/payments/order-payment.model');
  const orders=require('../src/models/orders/order.model'), items=require('../src/models/orders/order-item.model');
  const shipment=require('../src/models/shipping/shipment.model'), history=require('../src/models/orders/state-history.model');
  const state=require('../src/services/orders/state.service'), query=require('../src/services/orders/query.service');
  const originals=[db.runInTransaction,payment.findOrderForPayment,orders.updateOrderStatus,orders.findOrderById,items.findItemsOfOrder,items.findComponentsOfOrder,shipment.findShipment,history.insertOrderStateEvent,history.findOrderHistory];
  const order={order_id:9,user_id:7,order_status:'in_production',payment_method:'VNPAY',payment_status:'paid'};
  db.runInTransaction=async(_,fn)=>fn('tx');payment.findOrderForPayment=async()=>({...order});
  orders.updateOrderStatus=async({toStatus})=>{order.order_status=toStatus;return true;};orders.findOrderById=async()=>({...order});
  items.findItemsOfOrder=async()=>[];items.findComponentsOfOrder=async()=>[];shipment.findShipment=async()=>({status:'shipping'});
  history.insertOrderStateEvent=async()=>{};history.findOrderHistory=async()=>[];
  try {
    await state.transitionOrder({user:{id:1,role:'admin'},params:{orderId:'9'},body:{status:'handed_over'}});
    const view=await query.getOrder({user:{id:7,role:'customer'},params:{orderId:'9'}});
    assert.equal(view.order_status,'handed_over');
    await assert.rejects(query.getOrder({user:{id:8,role:'customer'},params:{orderId:'9'}}),{status:404});
  } finally {[db.runInTransaction,payment.findOrderForPayment,orders.updateOrderStatus,orders.findOrderById,items.findItemsOfOrder,items.findComponentsOfOrder,shipment.findShipment,history.insertOrderStateEvent,history.findOrderHistory]=originals;}
});
