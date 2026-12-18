const {test}=require('node:test');
const assert=require('node:assert/strict');
const validator=require('../src/validators/wishlist.validator');
const model=require('../src/models/wishlist.model');
const db=require('../src/models/payments/db-session.model');

// Lấy danh tính từ phiên và giới hạn chức năng cho khách hàng.
test('wishlist nhận danh tính Customer từ phiên và mã sản phẩm hợp lệ',()=>{
  assert.deepEqual(validator.productCommand({user:{id:4,role:'customer'},params:{productId:'7'}}),{userId:4,productId:7});
  assert.throws(()=>validator.productCommand({user:{id:4,role:'admin'},params:{productId:'7'}}),e=>e.status===403);
  assert.throws(()=>validator.productCommand({user:{id:4,role:'customer'},params:{productId:'0'}}),e=>e.status===400);
});

// Kiểm tra truy vấn đọc và xóa đều ràng buộc theo chủ danh sách.
test('đọc và xóa wishlist theo đúng user của phiên với truy vấn tham số',async()=>{
  const original=db.createRequest; const queries=[];
  db.createRequest=async()=>({values:{},input(k,t,v){this.values[k]=v;return this;},async query(sql){queries.push({sql,values:this.values});return {recordset:[],rowsAffected:[0]};}});
  try {await model.list(4);await model.remove(4,7);assert.equal(queries[0].values.userId,4);assert.deepEqual(queries[1].values,{userId:4,productId:7});assert.match(queries[1].sql,/user_id\s*=\s*@userId/i);}
  finally{db.createRequest=original;}
});

// Gửi lại cùng mã sản phẩm để kiểm tra không tạo bản ghi trùng.
test('thêm sản phẩm đang bán idempotent bằng khóa, từ chối sản phẩm không tồn tại',async()=>{
  const oldCreate=db.createRequest,oldTx=db.runInTransaction;let active=true;const queries=[];
  db.runInTransaction=async(_tx,fn)=>fn({});
  db.createRequest=async()=>({input(){return this;},async query(sql){queries.push(sql);return {recordset:/SELECT product_id FROM dbo.products/.test(sql)&&active?[{product_id:7}]:[]};}});
  try {
    assert.equal(await model.add(4,7),true);assert.match(queries[1],/UPDLOCK, HOLDLOCK/);assert.match(queries[1],/IF NOT EXISTS/);
    active=false;queries.length=0;assert.equal(await model.add(4,7),false);assert.equal(queries.length,1);
  } finally {db.createRequest=oldCreate;db.runInTransaction=oldTx;}
});

// Gọi trực tiếp API khi chưa đăng nhập để kiểm tra quyền ở máy chủ.
test('API wishlist từ chối khách chưa đăng nhập và Admin, đọc theo phiên Customer',async t=>{
  const express=require('express'),app=express();
  app.use((req,_res,next)=>{const role=req.get('x-test-role');if(role)req.user={id:4,role};next();});
  app.use('/api/wishlist',require('../src/routes/wishlist.routes'));
  app.use((err,_req,res,_next)=>res.status(err.status||500).json({error:err.code}));
  const old=model.list;model.list=async id=>{assert.equal(id,4);return [7];};
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();model.list=old;});
  const url=`http://127.0.0.1:${server.address().port}/api/wishlist`;
  assert.equal((await fetch(url)).status,401);
  assert.equal((await fetch(url,{headers:{'x-test-role':'admin'}})).status,403);
  const result=await fetch(url,{headers:{'x-test-role':'customer'}});
  assert.equal(result.status,200);assert.deepEqual((await result.json()).data.product_ids,[7]);
});
