// Opt-in: base PR69 server, isolated clone, externally supplied synthetic credentials/print fixture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const {createHash,randomUUID}=require('node:crypto');
const {JSDOM}=require('jsdom');const db=require('../src/config/database');
assert.equal(process.env.SQL_SERVER,'127.0.0.1');assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR69Integration_[a-f0-9]{8}$/);
const base=process.env.APP_BASE_URL;assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const auth=JSON.parse(fs.readFileSync(process.env.ADMIN_PR69_TEST_AUTH,'utf8'));
const fixture=JSON.parse(fs.readFileSync(process.env.ADMIN_PR69_PRINT_FIXTURE,'utf8'));
assert.equal(fixture.synthetic,true);assert.equal(fixture.database,process.env.SQL_DATABASE);
const root=path.resolve(__dirname,'../..'),cookies=[],report={database:process.env.SQL_DATABASE,environment:'jsdom UI with real HTTP/auth/SQL/R2; no live browser',cases:[]};
let pool,reviewRestore,templates=[],designId;
async function response(resource,cookie,options={}){return fetch(base+'/api/'+resource,{...options,headers:{Origin:base,...(cookie?{Cookie:cookie}:{}),...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});}
async function json(resource,cookie,options={}){const r=await response(resource,cookie,options),body=await r.json();if(!r.ok)throw Object.assign(Error(body.error?.code||'HTTP_'+r.status),{status:r.status});return body;}
async function login(account){const r=await response('auth/login',null,{method:'POST',body:JSON.stringify({email:account.email,password:account.password})});assert.equal(r.status,200);const cookie=r.headers.getSetCookie()[0].split(';')[0];cookies.push(cookie);return cookie;}
async function wait(fn){const end=Date.now()+25000;while(!fn()){if(Date.now()>end)throw Error('UI timeout');await new Promise(r=>setTimeout(r,20));}}
(async()=>{
 pool=await db.getPool();const identity=(await pool.request().query("SELECT DB_NAME() db,CONVERT(INT,SERVERPROPERTY('EngineEdition')) edition")).recordset[0];assert.equal(identity.db,process.env.SQL_DATABASE);assert.equal(identity.edition,4);
 const admin=await login(auth.admin),customer=await login(auth.customer);
 const dom=new JSDOM('<div id="reviews"></div>',{url:base+'/admin.html#reviews'});const reviewsRoot=dom.window.document.querySelector('#reviews');
 const {manageAdminReviews}=await import(pathToFileURL(root+'/js/admin/reviews.js').href);
 const requests=[];const reviews=manageAdminReviews({root:reviewsRoot,request:async(resource,options)=>{requests.push({resource,method:options?.method||'GET'});return json(resource,admin,options);}});
 try{
  await reviews.load();const selected=reviewsRoot.querySelector('[data-review-select][aria-pressed="true"]');assert.ok(selected);
  const id=Number(selected.dataset.reviewSelect);const original=(await pool.request().input('id',db.sql.Int,id).query('SELECT status FROM reviews WHERE review_id=@id')).recordset[0];reviewRestore={id,status:original.status};
  assert.equal(reviewsRoot.querySelector('[data-review-save]').disabled,true);assert.match(reviewsRoot.textContent,/Phản hồi.*chưa/);
  const image=reviewsRoot.querySelector('img');if(image){const unavailable=await fetch(base+image.getAttribute('src'),{headers:{Cookie:admin}});assert.equal(unavailable.status,404);image.dispatchEvent(new dom.window.Event('error'));assert.match(reviewsRoot.textContent,/Không tải được ảnh/);}
  for(let i=0;i<2;i++){
   const previous=(await pool.request().input('id',db.sql.Int,id).query('SELECT status FROM reviews WHERE review_id=@id')).recordset[0].status;
   reviewsRoot.querySelector('[data-review-toggle]').click();await wait(()=>!reviewsRoot.querySelector('[data-review-toggle]').disabled&&reviewsRoot.textContent.includes('Đã cập nhật trạng thái'));
   const next=(await pool.request().input('id',db.sql.Int,id).query('SELECT status FROM reviews WHERE review_id=@id')).recordset[0].status;assert.notEqual(next,previous);
  }
  assert.ok(!requests.some(r=>r.method==='PUT'));report.cases.push({name:'Base Reviews API: list, disabled reply, unavailable image and hide/show through UI',passed:true,image404Checked:Boolean(image)});
 }finally{reviews.dispose();dom.window.close();}
 // Exercise the actual print UI handlers, including the HTTP file gate and Blob download.
 for(const [tag,component]of [['SP7',null],['SP8',1],['SP8',2]]){
  const job=fixture.jobs.find(j=>j.tag===tag);assert.ok(job);
  const page=new JSDOM(fs.readFileSync(root+'/admin.html','utf8'),{url:base+'/admin.html#print'});
  page.window.matchMedia=()=>({matches:false});let bytesPromise,filename,binaryUrl;
  page.window.URL.createObjectURL=blob=>{bytesPromise=blob.arrayBuffer().then(b=>Buffer.from(b));return 'blob:qa';};page.window.URL.revokeObjectURL=()=>{};
  page.window.HTMLAnchorElement.prototype.click=function(){filename=this.download;};
  const {mountAdminPrint}=await import(pathToFileURL(root+'/js/admin/print.js').href);
  const panel=page.window.document.querySelector('[data-admin-panel="print"]');panel.hidden=false;
  mountAdminPrint(page.window.document,(url,options)=>json(url,admin,options),url=>{binaryUrl=url;return fetch(new URL(url,base),{headers:{Cookie:admin}});});
  try{
   const selector='[data-print-open="'+job.itemId+':'+(component??0)+'"]';await wait(()=>panel.querySelector(selector));panel.querySelector(selector).click();
   await wait(()=>panel.querySelector('[data-print-detail] [data-print-download]'));const button=panel.querySelector('[data-print-detail] [data-print-download]');assert.equal(button.disabled,false);button.click();
   await wait(()=>bytesPromise&&filename);const bytes=await bytesPromise;assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   const listing=await json('admin/orders/'+job.orderId+'/print-files',admin);const file=listing.files.find(f=>f.order_item_id===job.itemId&&(f.component_no??null)===component);assert.ok(binaryUrl.endsWith('/'+file.file_id));
   const expected=Buffer.from(await(await fetch(new URL(binaryUrl,base),{headers:{Cookie:admin}})).arrayBuffer());assert.ok(bytes.equals(expected));
   assert.equal(panel.querySelector('[data-start-production]'),null);
   report.cases.push({name:tag+' UI download component '+(component??0),passed:true,fileId:file.file_id,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),filename});
  }finally{page.window.close();}
 }
 // A freshly authored synthetic template is the positive fixture; real pending templates are never promoted.
 const code='PR69_SYN_'+randomUUID().replaceAll('-','');
 const canvas={source_images:[1,2,3].map(slot_index=>({slot_index,file_id:null,filter:'none'})),image_transforms:[1,2,3].map(slot_index=>({slot_index,x:10,y:slot_index*100,width:100,height:90,crop:{x:0,y:0,width:1,height:1},rotation:0,z_index:slot_index})),text_layers:[],sticker_layers:[],background:{type:'color',value:'#FFFFFF'},locked_zones:[],qr_zone:null};
 const pendingBefore=(await pool.request().query("SELECT template_id,license_status FROM templates WHERE template_code LIKE 'TPL-%' ORDER BY template_id")).recordset;
 const created=(await pool.request().input('code',db.sql.VarChar(64),code).input('canvas',db.sql.NVarChar(db.sql.MAX),JSON.stringify(canvas)).query(`
 INSERT templates(template_code,template_version,name,physical_size,config_json,preview_path,source_url,license_source,license_status,is_active)
 OUTPUT INSERTED.template_id VALUES(@code,1,N'Synthetic authored QA template','5x15',@canvas,'assets/studio/backgrounds/bg-01-5x15.png','https://example.test/pr69-synthetic',N'New synthetic geometry authored by this test; QA only','confirmed',1);
 INSERT templates(template_code,template_version,name,physical_size,config_json,preview_path,is_active)
 OUTPUT INSERTED.template_id VALUES(@code+'_PENDING',1,N'Pending QA template','5x15',@canvas,'assets/studio/backgrounds/bg-01-5x15.png',1);
 `)).recordsets;templates=created.map(rows=>rows[0].template_id);
 for(const id of templates)await pool.request().input('id',db.sql.Int,id).query('INSERT template_products(template_id,product_id,component_no) VALUES(@id,1,1);');
 const catalog=async product=>(await json('assets?type=template&product_id='+product+'&search='+code)).data.items;
 assert.deepEqual((await catalog(1)).map(t=>t.id),[templates[0]]);assert.equal((await catalog(2)).length,0);
 const saved=(await json('designs',customer,{method:'POST',body:JSON.stringify({product_id:1,template_id:templates[0],canvas_config_json:canvas})})).data;designId=saved.design_id;assert.ok(designId);
 const reopened=(await json('designs/'+designId+'?version_id='+saved.version_id,customer)).data;assert.equal(reopened.template_id,templates[0]);assert.deepEqual(JSON.parse(reopened.canvas_config_json),canvas);
 const blocked=await response('designs',customer,{method:'POST',body:JSON.stringify({product_id:1,template_id:templates[1],canvas_config_json:canvas})});assert.equal(blocked.status,404);
 assert.deepEqual((await pool.request().query("SELECT template_id,license_status FROM templates WHERE template_code LIKE 'TPL-%' ORDER BY template_id")).recordset,pendingBefore);
 report.cases.push({name:'Synthetic eligible template appears only on SP1; save/reopen exact canvas; pending template blocked; original licenses unchanged',passed:true});
 console.log(JSON.stringify(report));
})().catch(e=>{report.error=e.message;console.error(e.message);process.exitCode=1;}).finally(async()=>{
 try{
  if(pool){if(reviewRestore)await pool.request().input('id',db.sql.Int,reviewRestore.id).input('status',db.sql.VarChar(20),reviewRestore.status).query('UPDATE reviews SET status=@status WHERE review_id=@id;');
   if(designId)await pool.request().input('id',db.sql.Int,designId).query('DELETE design_version_files WHERE design_id=@id; DELETE design_versions WHERE design_id=@id; DELETE designs WHERE design_id=@id;');
   for(const id of templates)await pool.request().input('id',db.sql.Int,id).query('DELETE template_products WHERE template_id=@id; DELETE templates WHERE template_id=@id;');}
  for(const cookie of cookies)await response('auth/logout',cookie,{method:'POST',body:'{}'});report.fixtureRestored=true;
 }catch(error){report.cleanupError=error.code||error.message;process.exitCode=1;}
 if(process.env.ADMIN_PR69_REPORT)fs.writeFileSync(process.env.ADMIN_PR69_REPORT,JSON.stringify(report,null,2));await db.closePool();
});
