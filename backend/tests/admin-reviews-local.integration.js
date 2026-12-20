// Kiểm thử tích hợp thực của PR67 cho API, đăng nhập, SQL và R2; cần danh mục dữ liệu thử được cấp riêng.
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const {createHash}=require('node:crypto');
const db=require('../src/config/database');
async function run(){
 assert.equal(process.env.ADMIN_REVIEW_TEST_BUCKET_CONFIRMED,'true');assert.equal(process.env.SQL_SERVER,'127.0.0.1');assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR67Reviews_[a-f0-9]{8}$/);
 const base=process.env.APP_BASE_URL;assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
 const fixture=JSON.parse(fs.readFileSync(process.env.ADMIN_REVIEW_QA_MANIFEST,'utf8'));assert.equal(fixture.database,process.env.SQL_DATABASE);
 const pool=await db.getPool();assert.equal((await pool.request().query('SELECT DB_NAME() db')).recordset[0].db,fixture.database);
 const report={pr67:'5a061bb6192d8b57b786d66c3a8592d6387ffd6e',database:fixture.database,environment:'real HTTP/auth, SQL Express, R2 test and jsdom UI',synthetic:true,cases:[]};
 const sessions=[];let admin,original;
 async function request(resource,cookie,options={}){const response=await fetch(base+'/api/'+resource,{...options,headers:{Origin:base,...(cookie?{Cookie:cookie}:{}),...(options.body?{'Content-Type':'application/json'}:{}),...options.headers},signal:AbortSignal.timeout(45000)});return response;}
 async function json(resource,cookie,options){const response=await request(resource,cookie,options);const data=await response.json();if(!response.ok)throw Object.assign(Error(data?.error?.message||'Request failed'),{status:response.status});return data;}
 async function login(role){const a=fixture.accounts[role];const response=await request('auth/login',null,{method:'POST',body:JSON.stringify({email:a.email,password:a.password})});assert.equal(response.status,200);const cookie=response.headers.getSetCookie()[0]?.split(';')[0];assert.ok(cookie);sessions.push(cookie);return cookie;}
 async function check(name,fn){try{report.cases.push({name,outcome:'PASS',...await fn()});}catch(error){report.cases.push({name,outcome:'FAIL',error:{code:error.code||error.name,message:error.message}});}}
 const id=fixture.reviews[0].id;
 const mutations=[['admin/reviews','GET'],[`admin/reviews/${id}/status`,'PATCH'],[`admin/reviews/${id}/reply`,'PUT'],[`admin/reviews/images/${fixture.imageIds[0]}`,'GET']];
 const read=async()=>{const list=await json('admin/reviews?page=1&limit=50',admin);return list.data.reviews.find(r=>r.review_id===id);};
 try{
  admin=await login('admin');const customer=await login('customer');original=await read();assert.ok(original);
  await check('All four APIs reject Guest401 and Customer403',async()=>{for(const[url,method]of mutations){const options={method,...(method==='PATCH'?{body:JSON.stringify({status:'hidden'})}:method==='PUT'?{body:JSON.stringify({reply:'Forbidden'})}:{})};assert.equal((await request(url,null,options)).status,401);assert.equal((await request(url,customer,options)).status,403);}});
  await check('Admin GET reviews filters product/status and paginates real rows',async()=>{
   const first=await json('admin/reviews?page=1&limit=6',admin),second=await json('admin/reviews?page=2&limit=6',admin);assert.equal(first.data.reviews.length,6);assert.equal(second.data.reviews.length,1);assert.equal(first.data.total,7);
   const filtered=await json(`admin/reviews?page=1&limit=6&product_id=${fixture.reviews[0].productId}&status=visible`,admin);assert.ok(filtered.data.reviews.length);assert.ok(filtered.data.reviews.every(r=>r.product_id===fixture.reviews[0].productId&&r.status==='visible'));return{total:7,pages:2};
  });
  await check('Admin PUT reply creates/edits and GET persists exact text',async()=>{
   for(const reply of [' Cảm ơn bạn — QA API lần 1 ','Phản hồi QA lần 2 <b>văn bản thuần</b>']){await json(`admin/reviews/${id}/reply`,admin,{method:'PUT',body:JSON.stringify({reply})});assert.equal((await read()).admin_reply,reply.trim());}
   assert.equal((await request(`admin/reviews/${id}/reply`,admin,{method:'PUT',body:JSON.stringify({reply:' '})})).status,400);
   assert.equal((await request(`admin/reviews/${id}/reply`,admin,{method:'PUT',body:JSON.stringify({reply:'x'.repeat(1001)})})).status,400);
  });
  await check('Admin PATCH hidden/visible persists independently from reply',async()=>{
   const reply=(await read()).admin_reply;for(const status of ['hidden','visible']){await json(`admin/reviews/${id}/status`,admin,{method:'PATCH',body:JSON.stringify({status})});const row=await read();assert.equal(row.status,status);assert.equal(row.admin_reply,reply);}
  });
  await check('Mutation Origin guard remains enforced',async()=>{for(const suffix of ['reply','status']){const options={method:suffix==='reply'?'PUT':'PATCH',headers:{Origin:'https://untrusted.example'},body:JSON.stringify(suffix==='reply'?{reply:'No'}:{status:'hidden'})};assert.equal((await request(`admin/reviews/${id}/${suffix}`,admin,options)).status,403);}});
  await check('Admin GET images reads two real QA R2 PNGs including hidden review',async()=>{
   await json(`admin/reviews/${id}/status`,admin,{method:'PATCH',body:JSON.stringify({status:'hidden'})});const files=[];
   for(const[index,fileId]of fixture.imageIds.entries()){const response=await request(`admin/reviews/images/${fileId}`,admin);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/^image\/png/);assert.equal(response.headers.get('cache-control'),'no-store');const buffer=Buffer.from(await response.arrayBuffer()),sha256=createHash('sha256').update(buffer).digest('hex');assert.equal(sha256,fixture.expectedImageHashes[index]);files.push({fileId,bytes:buffer.length,sha256});}
   assert.equal((await request('admin/reviews/images/2147483647',admin)).status,404);return{files};
  });
  await check('Actual Reviews UI saves reply and toggles via separate real API calls',async()=>{
   const {JSDOM}=require('jsdom');const dom=new JSDOM(fs.readFileSync(path.resolve(__dirname,'../../admin.html'),'utf8'),{url:base+'/admin.html#reviews'});
   const root=dom.window.document.querySelector('#admin-reviews-content');let app;
   const wait=async predicate=>{for(let n=0;n<200;n++){if(predicate())return;await new Promise(r=>setTimeout(r,50));}throw Error('UI timeout');};
   try{
    const {manageAdminReviews}=await import('../../js/admin/reviews.js');const calls=[];
    app=manageAdminReviews({root,request:async(url,opts)=>{if(opts?.method)calls.push({url,method:opts.method});return json(url,admin,opts);}});await app.load();root.querySelector(`[data-review-select="${id}"]`).click();assert.ok(root.classList.contains('ar-detail-open'));
    const textarea=root.querySelector('textarea');textarea.value='Phản hồi lưu từ UI QA';root.querySelector('[data-review-reply]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await wait(()=>root.textContent.includes('Đã lưu phản hồi'));assert.equal((await read()).admin_reply,'Phản hồi lưu từ UI QA');
    root.querySelector('textarea').value='Bản nháp chưa lưu';root.querySelector('textarea').dispatchEvent(new dom.window.Event('input',{bubbles:true}));root.querySelector('[data-review-toggle]').click();await wait(()=>root.textContent.includes('Đã cập nhật trạng thái'));
    assert.equal((await read()).admin_reply,'Phản hồi lưu từ UI QA');assert.equal(root.querySelector('textarea').value,'Bản nháp chưa lưu');assert.deepEqual(calls.map(c=>c.method),['PUT','PATCH']);root.querySelector('[data-review-back]').click();assert.equal(root.classList.contains('ar-detail-open'),false);return{calls};
   }finally{app?.dispose();dom.window.close();}
  });
  const constraints=(await pool.request().query('SELECT COUNT(*) n FROM (SELECT is_disabled,is_not_trusted FROM sys.foreign_keys UNION ALL SELECT is_disabled,is_not_trusted FROM sys.check_constraints)c WHERE is_disabled=1 OR is_not_trusted=1')).recordset[0].n;assert.equal(constraints,0);report.constraintsTrusted=true;
 }finally{
  if(admin&&original){await json(`admin/reviews/${id}/reply`,admin,{method:'PUT',body:JSON.stringify({reply:original.admin_reply})});await json(`admin/reviews/${id}/status`,admin,{method:'PATCH',body:JSON.stringify({status:original.status})});report.fixtureRestored=true;}
  for(const cookie of sessions)assert.equal((await request('auth/logout',cookie,{method:'POST',body:'{}'})).status,200);
  for(const a of Object.values(fixture.accounts))await pool.request().input('id',db.sql.Int,a.id).input('email',db.sql.VarChar(254),a.email).query("UPDATE dbo.users SET status='locked' WHERE user_id=@id AND email=@email AND display_name IN(N'QA Reviews Admin',N'Khách QA Đánh giá')");
  report.qaLoggedOutAndLocked=true;if(process.env.ADMIN_REVIEW_REPORT)fs.writeFileSync(process.env.ADMIN_REVIEW_REPORT,JSON.stringify(report,null,2)+'\n');
 }
 console.log(JSON.stringify(report,null,2));assert.ok(report.cases.every(c=>c.outcome==='PASS'));return report;
}
module.exports={run};if(require.main===module)run().catch(e=>{console.error(e.code||e.name,e.message);process.exitCode=1}).finally(db.closePool);
