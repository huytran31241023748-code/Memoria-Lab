// Kiểm thử tích hợp API, giao diện và xác thực của PR67 bằng cơ sở dữ liệu cùng danh mục thử riêng.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const db=require('../src/config/database');
async function run(){
 assert.equal(process.env.SQL_SERVER,'127.0.0.1');assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR67Reviews_[a-f0-9]{8}$/);
 const base=process.env.APP_BASE_URL;assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
 const fixture=JSON.parse(fs.readFileSync(process.env.ADMIN_USERS_QA_MANIFEST,'utf8'));assert.equal(fixture.database,process.env.SQL_DATABASE);assert.ok(fixture.target.email.startsWith(fixture.prefix));assert.notEqual(fixture.target.id,fixture.admin.id);
 const pool=await db.getPool();assert.equal((await pool.request().query('SELECT DB_NAME() db')).recordset[0].db,fixture.database);
 const actual=(await pool.request().input('id',db.sql.Int,fixture.target.id).input('email',db.sql.VarChar(254),fixture.target.email).query('SELECT role,status FROM dbo.users WHERE user_id=@id AND email=@email')).recordset[0];assert.equal(actual?.role,'customer');assert.equal(actual.status,'active');
 const report={pr67:'5a061bb6192d8b57b786d66c3a8592d6387ffd6e',database:fixture.database,environment:'real HTTP/auth/SQL, actual Users module in jsdom',targetId:fixture.target.id,cases:[]};
 const sessions=[];let admin,oldCookie,newCookie,app,dom;
 async function request(resource,cookie,options={}){return fetch(base+'/api/'+resource,{...options,headers:{Origin:base,...(cookie?{Cookie:cookie}:{}),...(options.body?{'Content-Type':'application/json'}:{}),...options.headers},signal:AbortSignal.timeout(30000)});}
 async function json(resource,cookie,options){const r=await request(resource,cookie,options),body=await r.json();if(!r.ok)throw Object.assign(Error(body?.error?.message||'Request failed'),{status:r.status});return body;}
 async function login(a){const r=await request('auth/login',null,{method:'POST',body:JSON.stringify({email:a.email,password:a.password})});assert.equal(r.status,200);const cookie=r.headers.getSetCookie()[0]?.split(';')[0];assert.ok(cookie);sessions.push(cookie);return cookie;}
 async function check(name,fn){try{report.cases.push({name,outcome:'PASS',...await fn()});}catch(e){report.cases.push({name,outcome:'FAIL',error:{code:e.code||e.name,message:e.message}});}}
 const wait=async predicate=>{for(let i=0;i<200;i++){if(predicate())return;await new Promise(r=>setTimeout(r,30));}throw Error('Users UI timeout');};
 try{
  admin=await login(fixture.admin);oldCookie=await login(fixture.target);
  await check('Admin list paginates 20 + 3 accounts with global total and no secrets',async()=>{
   const a=(await json('admin/users?page=1&limit=20',admin)).data,b=(await json('admin/users?page=2&limit=20',admin)).data;assert.equal(a.total,fixture.expectedTotal);assert.equal(a.users.length,20);assert.equal(b.users.length,3);assert.equal(new Set([...a.users,...b.users].map(u=>u.user_id)).size,fixture.expectedTotal);
   for(const u of [...a.users,...b.users])assert.ok(Object.keys(u).every(k=>!/password|token|session|secret/i.test(k)));return{total:a.total,pageCounts:[a.users.length,b.users.length]};
  });
  await check('Users GET/PATCH reject Guest401 and Customer403',async()=>{
   for(const[resource,options]of [['admin/users?page=1&limit=20',{}],[`admin/users/${fixture.target.id}/status`,{method:'PATCH',body:JSON.stringify({status:'active'})}]]){assert.equal((await request(resource,null,options)).status,401);assert.equal((await request(resource,oldCookie,options)).status,403);}
  });
  await check('Users status rejects bad Origin403 and invalid status400',async()=>{
   assert.equal((await request(`admin/users/${fixture.target.id}/status`,admin,{method:'PATCH',headers:{Origin:'https://untrusted.example'},body:JSON.stringify({status:'locked'})})).status,403);
   assert.equal((await request(`admin/users/${fixture.target.id}/status`,admin,{method:'PATCH',body:JSON.stringify({status:'disabled'})})).status,400);
  });
  const {JSDOM}=require('jsdom');dom=new JSDOM(fs.readFileSync(path.resolve(__dirname,'../../admin.html'),'utf8'),{url:base+'/admin.html#users'});const root=dom.window.document.querySelector('#admin-users-content'),calls=[];
  const {manageAdminUsers}=await import('../../js/admin/users.js');app=manageAdminUsers({root,request:async(url,options)=>{calls.push({url,method:options?.method||'GET'});return json(url,admin,options);}});await app.load();
  await check('Actual Users UI pages, quick view and confirmation cancel use existing account data',async()=>{
   assert.equal(root.querySelector('[data-au-total]').textContent,String(fixture.expectedTotal));root.querySelector('[data-au-next]').click();await wait(()=>root.querySelector(`[data-au-view="${fixture.target.id}"]`));const count=calls.length;root.querySelector(`[data-au-view="${fixture.target.id}"]`).click();assert.ok(root.querySelector('[data-au-detail]').open);assert.equal(calls.length,count);
   root.querySelector('[data-au-detail] [data-au-status]').click();assert.ok(root.querySelector('[data-au-confirm]').open);root.querySelector('[data-au-cancel]').click();assert.equal(calls.filter(c=>c.method==='PATCH').length,0);return{getRequests:calls.filter(c=>c.method==='GET').map(c=>c.url)};
  });
  await check('Customer session works before lock',async()=>{assert.equal((await request('auth/me',oldCookie)).status,200);});
  await check('Confirmed UI lock succeeds, updates UI and revokes old customer session in SQL',async()=>{
   root.querySelector('[data-au-detail] [data-au-status]').click();root.querySelector('[data-au-confirm-save]').click();await wait(()=>!root.querySelector('[data-au-confirm]').open);assert.match(root.querySelector('[data-au-detail]').textContent,/Đã khóa/);assert.match(root.querySelector('[data-au-notice]').textContent,/Đã khóa/);
   assert.equal((await request('auth/me',oldCookie)).status,401);
   const sessions=(await pool.request().input('id',db.sql.Int,fixture.target.id).query('SELECT COUNT(*) active_sessions FROM dbo.auth_sessions WHERE user_id=@id AND revoked_at IS NULL')).recordset[0].active_sessions;assert.equal(sessions,0);
   const lockedLogin=await request('auth/login',null,{method:'POST',body:JSON.stringify({email:fixture.target.email,password:fixture.target.password})});assert.equal(lockedLogin.status,401);return{oldSessionHttp:401,activeSessionsAfterLock:sessions};
  });
  await check('Confirmed UI unlock allows fresh login; old session stays revoked',async()=>{
   root.querySelector('[data-au-detail] [data-au-status]').click();root.querySelector('[data-au-confirm-save]').click();await wait(()=>!root.querySelector('[data-au-confirm]').open);assert.match(root.querySelector('[data-au-detail]').textContent,/Hoạt động/);newCookie=await login(fixture.target);assert.equal((await request('auth/me',newCookie)).status,200);assert.equal((await request('auth/me',oldCookie)).status,401);return{freshSessionHttp:200,oldSessionHttp:401};
  });
  report.uiMutations=calls.filter(c=>c.method==='PATCH');assert.equal(report.uiMutations.length,2);
 }finally{
  app?.dispose();dom?.window.close();
  if(admin){await json(`admin/users/${fixture.target.id}/status`,admin,{method:'PATCH',body:JSON.stringify({status:'active'})});report.targetRestoredActive=true;}
  for(const cookie of sessions){const r=await request('auth/logout',cookie,{method:'POST',body:'{}'});assert.ok([200,401].includes(r.status));}
  await pool.request().input('id',db.sql.Int,fixture.target.id).query('UPDATE dbo.auth_sessions SET revoked_at=SYSUTCDATETIME() WHERE user_id=@id AND revoked_at IS NULL');
  report.automatedSessionsRevoked=true;if(process.env.ADMIN_USERS_REPORT)fs.writeFileSync(process.env.ADMIN_USERS_REPORT,JSON.stringify(report,null,2)+'\n');
 }
 console.log(JSON.stringify(report,null,2));assert.ok(report.cases.every(c=>c.outcome==='PASS'));return report;
}
module.exports={run};if(require.main===module)run().catch(e=>{console.error(e.code||e.name,e.message);process.exitCode=1}).finally(db.closePool);
