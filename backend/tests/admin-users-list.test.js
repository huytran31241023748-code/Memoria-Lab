const {test} = require('node:test');
const assert = require('node:assert/strict');
const validator = require('../src/validators/auth/users-management.validator');
const service = require('../src/services/auth/users-management.service');
const model = require('../src/models/auth/users-management.model');
const db = require('../src/models/payments/db-session.model');

// Kiểm tra vai trò trước khi cho phép truy vấn danh sách tài khoản.
test('danh sách người dùng chỉ cho Admin và phân trang có giới hạn', () => {
  assert.deepEqual(validator.listManagedUsers({user:{id:1,role:'admin'},query:{page:'2',limit:'10'}}),{page:2,limit:10,offset:10,q:""});
  assert.throws(()=>validator.listManagedUsers({user:{id:2,role:'customer'}}),e=>e.status===403);
  assert.throws(()=>validator.listManagedUsers({user:{id:1,role:'admin'},query:{limit:'1000'}}),e=>e.status===400);
});

test('khóa và mở khóa chỉ nhận Admin, ID và trạng thái hợp lệ', () => {
  const user={id:1,role:'admin'};
  assert.deepEqual(validator.updateManagedUser({user,params:{userId:'42'},body:{status:'locked'}}),{userId:42,status:'locked'});
  assert.deepEqual(validator.updateManagedUser({user,params:{userId:'42'},body:{status:'active'}}),{userId:42,status:'active'});
  assert.throws(()=>validator.updateManagedUser({user:{id:2,role:'customer'},params:{userId:'42'},body:{status:'locked'}}),e=>e.status===403);
  assert.throws(()=>validator.updateManagedUser({user,params:{userId:'42'},body:{status:'locked',role:'admin'}}),e=>e.status===400);
  assert.throws(()=>validator.updateManagedUser({user,params:{userId:'x'},body:{status:'locked'}}),e=>e.status===400);
});

// Kiểm tra việc khóa tài khoản và thu hồi phiên trong cùng giao dịch.
test('cập nhật trạng thái và thu hồi phiên trong cùng transaction', async () => {
  const oldTransaction=db.runInTransaction, oldRequest=db.createRequest; let statement, seen;
  db.runInTransaction=async(_,work)=>work('transaction');
  db.createRequest=async tx=>{seen=tx;return {input(){return this;},async query(sql){statement=sql;return {recordset:[sql.includes('sp_getapplock') ? {actor_active:true,active_admins:1,target_role:'customer',target_status:'active'} : {user_id:42,status:'locked'}]};}};};
  try { assert.deepEqual(await model.updateStatus({userId:42,status:'locked'}),{user_id:42,status:'locked'}); assert.equal(seen,'transaction'); assert.match(statement,/UPDATE dbo\.users/); assert.match(statement,/UPDATE dbo\.auth_sessions SET revoked_at/); }
  finally {db.runInTransaction=oldTransaction;db.createRequest=oldRequest;}
});

// Rà các trường trả về để tránh đưa dữ liệu xác thực vào danh sách.
test('truy vấn không trả mật khẩu, token hoặc dữ liệu phiên', async () => {
  const original=db.createRequest; let statement;
  db.createRequest=async()=>({input(){return this;},async query(sql){statement=sql;return {recordsets:[[{total:1}],[{user_id:4,display_name:'Khách',email:'test@example.test'}]]};}});
  try {
    const result=await model.listUsers({offset:0,limit:20});
    assert.equal(result.total,1);
    assert.doesNotMatch(statement,/password|token|session/i);
    assert.match(statement,/OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY/i);
  } finally {db.createRequest=original;}
});

test('service chỉ chuyển dữ liệu được phép của danh sách người dùng', async () => {
  const old=model.listUsers;model.listUsers=async()=>({total:1,users:[{user_id:4,email:'test@example.test'}]});
  try { const result=await service.listManagedUsers({user:{id:1,role:'admin'}}); assert.equal(result.users.length,1); assert.equal(result.page,1); }
  finally {model.listUsers=old;}
});

// Thử quyền truy cập qua bộ định tuyến thật với dữ liệu kiểm thử.
test('route Admin từ chối khách và chỉ phục vụ phiên Admin', async t => {
  const express=require('express'); const app=express();
  app.use((req,_res,next)=>{const role=req.get('x-test-role');if(role)req.user={id:1,role};next();});
  const old=model.listUsers; model.listUsers=async()=>({total:0,users:[]});
  app.use('/api/admin',require('../src/routes/admin.routes'));
  app.use((err,_req,res,_next)=>res.status(err.status||500).json({error:err.code}));
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();model.listUsers=old;});
  const url=`http://127.0.0.1:${server.address().port}/api/admin/users`;
  assert.equal((await fetch(url)).status,401);
  assert.equal((await fetch(url,{headers:{'x-test-role':'customer'}})).status,403);
  const response=await fetch(url,{headers:{'x-test-role':'admin'}});
  assert.equal(response.status,200);assert.deepEqual((await response.json()).data.users,[]);
});

// Bảo vệ người đang thao tác và tài khoản quản trị cuối cùng.
test('Admin không được tự khóa; service không gọi model khi bị chặn', async () => {
  const old = model.updateStatus;
  let called = false;
  model.updateStatus = async () => { called = true; };
  try {
    await assert.rejects(service.updateManagedUser({user:{id:8,role:'admin'},params:{userId:'8'},body:{status:'locked'}}), e => e.status === 409 && e.code === 'ADMIN_SELF_LOCK');
    assert.equal(called, false);
  } finally { model.updateStatus = old; }
});

test('kiểm tra lại người thao tác và Admin cuối trước khi ghi, dùng khóa transaction', async () => {
  const oldTransaction=db.runInTransaction, oldRequest=db.createRequest;
  let state, writes=0, guardSql;
  db.runInTransaction=async(_,work)=>work('transaction');
  db.createRequest=async tx=>{
    assert.equal(tx,'transaction');
    return {input(){return this;},async query(sql){
      if(sql.includes('sp_getapplock')) {guardSql=sql;return {recordset:[state]};}
      writes++;return {recordset:[{user_id:42,status:'locked'}]};
    }};
  };
  try {
    state={actor_active:false,active_admins:1,target_role:'admin',target_status:'active'};
    await assert.rejects(model.updateStatus({actorId:1,userId:42,status:'locked'}),e=>e.status===403);
    state={...state,actor_active:true};
    await assert.rejects(model.updateStatus({actorId:1,userId:42,status:'locked'}),e=>e.code==='ADMIN_LAST_ACTIVE');
    await assert.rejects(model.updateStatus({actorId:42,userId:42,status:'locked'}),e=>e.code==='ADMIN_SELF_LOCK');
    assert.equal(writes,0);
    state={...state,active_admins:2};
    assert.equal((await model.updateStatus({actorId:1,userId:42,status:'locked'})).status,'locked');
    assert.equal(writes,1);
    assert.match(guardSql,/@LockOwner = 'Transaction'/);
    assert.match(guardSql,/@LockMode = 'Exclusive'/);
  } finally {db.runInTransaction=oldTransaction;db.createRequest=oldRequest;}
});
