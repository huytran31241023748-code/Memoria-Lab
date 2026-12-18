// Test HTTP/SQL/R2 thật chỉ chạy khi chủ động bật; bộ *.test.js mặc định không nạp tệp này.
// Cung cấp môi trường SQL riêng, APP_BASE_URL, ADMIN_PRINT_QA_MANIFEST, đường dẫn module giải mã QR/PNG
// bên ngoài và ADMIN_PRINT_SP7_REPORT; xem hướng dẫn bàn giao SP7 local.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');
async function run() {
  assert.equal(process.env.ADMIN_PRINT_TEST_BUCKET_CONFIRMED, 'true');
  assert.equal(process.env.SQL_SERVER, '127.0.0.1', 'Only the local SQL test instance is allowed');
  const expectedDb = process.env.SQL_DATABASE;
  assert.match(expectedDb, /^MemoriaLab_CuongGD3_PR49Print_[a-f0-9]{8}$/);
  const base = process.env.APP_BASE_URL;
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture = JSON.parse(fs.readFileSync(process.env.ADMIN_PRINT_QA_MANIFEST, 'utf8'));
  assert.match(fixture.prefix, /^QA-PRINT-[a-f0-9]{8}$/);
  const { JSDOM } = require('jsdom');
  const { PNG } = require(process.env.ADMIN_PRINT_PNG_DECODER);
  const jsQR = require(process.env.ADMIN_PRINT_QR_DECODER);
  const report = { environment: 'isolated SQL Express, real HTTP auth + R2 test reads, jsdom UI',
    database: expectedDb, syntheticPayments: true, cases: [], uiRequests: [] };
  const cookies = [];
  const pool = await getPool();
  const identity = (await pool.request().query('SELECT DB_NAME() db,@@SERVERNAME server_name')).recordset[0];
  assert.equal(identity.db, expectedDb); assert.match(identity.server_name, /\\SQLEXPRESS02$/);
  const sp7 = fixture.jobs.find(j => j.tag === 'SP7');
  async function query(text, values = {}) {
    const req = pool.request();
    for (const [key, value] of Object.entries(values)) req.input(key, typeof value === 'number' ? sql.Int : sql.VarChar(254), value);
    return req.query(text);
  }
  for (const job of fixture.jobs) {
    const checked = (await query('SELECT order_code FROM dbo.orders o JOIN dbo.order_items i ON i.order_id=o.order_id WHERE o.order_id=@ord AND i.order_item_id=@item', {ord:job.orderId,item:job.itemId})).recordset[0];
    assert.ok(checked?.order_code.startsWith(fixture.prefix), 'Only synthetic fixture orders may be modified');
  }
  async function request(url, cookie) {
    return fetch(base + url, { headers: cookie ? {Cookie:cookie} : {}, signal:AbortSignal.timeout(45000) });
  }
  async function json(url, cookie) {
    const response = await request(url, cookie), data = await response.json();
    if (!response.ok) throw Object.assign(Error(data?.error?.message || `HTTP ${response.status}`), {status:response.status,code:data?.error?.code});
    return data;
  }
  async function login(role) {
    const a=fixture.accounts[role];
    const response = await fetch(base+'/api/auth/login', {method:'POST', headers:{Origin:base,'Content-Type':'application/json'}, body:JSON.stringify({email:a.email,password:a.password})});
    assert.equal(response.status,200,'Real QA login');
    const cookie=response.headers.getSetCookie()[0]?.split(';')[0]; assert.ok(cookie); cookies.push(cookie); return cookie;
  }
  async function check(name, fn) {
    try { report.cases.push({name,outcome:'PASS',...await fn()}); }
    catch(error) { report.cases.push({name,outcome:'FAIL',error:{code:error.code||error.name,message:error.message}}); }
  }
  async function ui(admin,job,component,options={}) {
    const dom=new JSDOM(fs.readFileSync(path.resolve(__dirname,'../../admin.html'),'utf8'),{url:base+'/admin.html#print'});
    try {
      const panel=dom.window.document.querySelector('[data-admin-panel="print"]'); panel.hidden=false;
      let bufferPromise,filename,binaryCalls=0;
      const wait=async fn=>{for(let n=0;n<500;n++){if(fn())return;await new Promise(r=>setTimeout(r,50));}throw Error('UI timed out');};
      dom.window.URL.createObjectURL=blob=>{bufferPromise=blob.arrayBuffer().then(a=>Buffer.from(a));return 'blob:qa';};
      dom.window.URL.revokeObjectURL=()=>{};
      dom.window.HTMLAnchorElement.prototype.click=function(){filename=this.download;};
      const {mountAdminPrint}=await import('../../js/admin/print.js');
      mountAdminPrint(dom.window.document, async url=>{
        report.uiRequests.push(url);
        if(url.endsWith('/print-files')&&options.apiError)throw Object.assign(Error('Injected print-files outage'),{status:503});
        const data=await json('/api/'+url,admin);
        if(url.endsWith('/print-files')&&options.listChange)data.files=data.files.map(f=>({...f,...options.listChange}));
        return data;
      }, async url=>{binaryCalls++;report.uiRequests.push(url);return request(url,admin);});
      const selector=`[data-print-open="${job.itemId}:${component??0}"]`;
      await wait(()=>panel.querySelector(selector));panel.querySelector(selector).click();
      await wait(()=>panel.querySelector('[data-print-detail] [data-print-download]'));
      const button=panel.querySelector('[data-print-detail] [data-print-download]');
      assert.equal(panel.querySelector('[data-start-production]'),null);
      if(options.locked) {
        assert.equal(button.disabled,true);assert.ok(panel.querySelector('[data-print-detail] .ap-lock')?.textContent.trim());
        button.click();assert.equal(binaryCalls,0);return {locked:true,reason:panel.querySelector('[data-print-detail] .ap-lock').textContent};
      }
      assert.equal(button.disabled,false);button.click();
      if(options.downloadFails){
        await wait(()=>panel.querySelector('[data-print-detail] .ap-lock'));
        assert.equal(panel.querySelector('[data-print-detail] [data-print-download]').disabled,true);
        assert.equal(filename,undefined);return {lockedAfterServerReject:true,reason:panel.querySelector('[data-print-detail] .ap-lock').textContent};
      }
      await wait(()=>filename);const buffer=await bufferPromise;
      assert.equal(binaryCalls,1);assert.match(filename,/\.png$/);
      if(component)assert.match(filename,new RegExp(`-tp${component}-`));
      return {buffer,filename,bytes:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex')};
    } finally {dom.window.close();}
  }
  let original;
  try {
    const admin=await login('admin'),customer=await login('customer');
    original=(await query(`SELECT i.print_file_id,i.print_file_status,i.memory_id,i.design_id,i.version_id,
      o.payment_status,o.order_status,d.user_id design_owner,f.user_id file_owner,f.size_bytes,f.status file_status,
      v.print_file_id original_file,m.public_code,m.owner_user_id memory_owner
      FROM dbo.order_items i JOIN dbo.orders o ON o.order_id=i.order_id JOIN dbo.designs d ON d.design_id=i.design_id
      JOIN dbo.design_versions v ON v.version_id=i.version_id JOIN dbo.files f ON f.file_id=i.print_file_id
      JOIN dbo.memories m ON m.memory_id=i.memory_id WHERE i.order_item_id=@item`,{item:sp7.itemId})).recordset[0];
    assert.ok(original?.print_file_id);assert.notEqual(original.print_file_id,original.original_file);
    const ids={item:sp7.itemId,ord:sp7.orderId,design:original.design_id,file:original.print_file_id};
    const detail=()=>json(`/api/admin/orders/${sp7.orderId}/print/detail?item_id=${sp7.itemId}`,admin);
    async function restore() {
      await query('UPDATE dbo.orders SET payment_status=@payment,order_status=@status WHERE order_id=@ord',{ord:sp7.orderId,payment:original.payment_status,status:original.order_status});
      await query('UPDATE dbo.order_items SET print_file_id=@file,print_file_status=@status,memory_id=@memory WHERE order_item_id=@item',{item:sp7.itemId,file:original.print_file_id,status:original.print_file_status,memory:original.memory_id});
      await query('UPDATE dbo.memories SET owner_user_id=@owner WHERE memory_id=@memory',{memory:original.memory_id,owner:original.memory_owner});
      await query('UPDATE dbo.designs SET user_id=@owner WHERE design_id=@design',{design:original.design_id,owner:original.design_owner});
      await query('UPDATE dbo.files SET user_id=@owner,size_bytes=@bytes,status=@status WHERE file_id=@file',{file:original.print_file_id,owner:original.file_owner,bytes:original.size_bytes,status:original.file_status});
    }
    await check('Guest401 and Customer403 on both unchanged APIs',async()=>{
      for(const suffix of ['',`/${original.print_file_id}`]){
        const url=`/api/admin/orders/${sp7.orderId}/print-files${suffix}`;
        assert.equal((await request(url)).status,401);assert.equal((await request(url,customer)).status,403);
      }
    });
    async function positive() {
      const data=(await detail()).data;assert.equal(data.download_eligible,true);assert.equal(data.print_file_id,original.print_file_id);assert.equal(data.can_start_production,false);
      const listing=await json(`/api/admin/orders/${sp7.orderId}/print-files`,admin);assert.deepEqual(Object.keys(listing),['files']);
      const found=listing.files.filter(f=>f.order_item_id===sp7.itemId&&f.component_no==null);assert.equal(found.length,1);
      assert.equal(found[0].file_id,original.print_file_id);assert.equal(found[0].status,'ready');
      const result=await ui(admin,sp7,null),png=PNG.sync.read(result.buffer);
      const decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);assert.ok(decoded,'Decode actual UI download');
      const expected=new URL('/memory.html',base);expected.searchParams.set('code',original.public_code);assert.equal(decoded.data,expected.href);
      assert.equal(result.sha256,'5f41dfb33a5a2ec844db045e44bf95baedf3871b427b4c2d1e82fb098a77fe9d');
      if(process.env.ADMIN_PRINT_DOWNLOAD_DIR){fs.mkdirSync(process.env.ADMIN_PRINT_DOWNLOAD_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.ADMIN_PRINT_DOWNLOAD_DIR,'SP7-UI-QR.png'),result.buffer);}
      delete result.buffer;return {...result,fileId:original.print_file_id,width:png.width,height:png.height,qrMatchesOrderMemory:true};
    }
    await check('SP7 positive: UI enables, downloads exact order QR PNG, QR decodes',positive);
    const negatives=[
      ['unpaid','UPDATE dbo.orders SET payment_status=\'unpaid\' WHERE order_id=@ord',{},'PRINT_PAYMENT_REQUIRED'],
      ['cancelled','UPDATE dbo.orders SET order_status=\'cancelled\' WHERE order_id=@ord',{},'PRINT_ORDER_CANCELLED'],
      ['QR link belongs to another user','UPDATE dbo.memories SET owner_user_id=@other WHERE memory_id=@memory',{memory:original.memory_id,other:fixture.accounts.admin.id},'PRINT_QR_NOT_READY'],
      ...['pending','processing','failed'].map(status=>[status,'UPDATE dbo.order_items SET print_file_id=NULL,print_file_status=@status WHERE order_item_id=@item',{status},'PRINT_QR_NOT_READY']),
      ['original pre-QR file','UPDATE dbo.order_items SET print_file_id=@original WHERE order_item_id=@item',{original:original.original_file},'PRINT_QR_NOT_READY'],
      ['foreign snapshot owner','UPDATE dbo.designs SET user_id=@other WHERE design_id=@design',{other:fixture.accounts.admin.id},'PRINT_SNAPSHOT_INVALID'],
      ['foreign PNG owner','UPDATE dbo.files SET user_id=@other WHERE file_id=@file',{other:fixture.accounts.admin.id},'PRINT_FILE_NOT_READY'],
    ];
    for(const [name,statement,values,code] of negatives)await check('SP7 DB negative: '+name,async()=>{
      try{await query(statement,{...ids,...values});const data=(await detail()).data;assert.equal(data.download_eligible,false);assert.equal(data.download_error,code);return {...await ui(admin,sp7,null,{locked:true}),code};}
      finally{await restore();}
    });
    for(const [name,options]of [['print-files API503',{apiError:true}],['wrong file_id',{listChange:{file_id:original.original_file}}],['wrong item',{listChange:{order_item_id:sp7.itemId+1}}],['wrong component',{listChange:{component_no:1}}]])await check('SP7 UI fault injection: '+name,()=>ui(admin,sp7,null,{...options,locked:true}));
    await check('SP7 real R2 size mismatch: server refuses, UI locks',async()=>{
      try{await query('UPDATE dbo.files SET size_bytes=@bytes WHERE file_id=@file',{file:original.print_file_id,bytes:Number(original.size_bytes)+1});return await ui(admin,sp7,null,{downloadFails:true});}
      finally{await restore();}
    });
    for(const [tag,component,assetName]of [['READY',null,'bought'],['SP8',1,'comboStrip'],['SP8',2,'comboFrame']])await check(`${tag} component ${component??0}: UI download regression`,async()=>{
      const result=await ui(admin,fixture.jobs.find(j=>j.tag===tag),component);assert.equal(result.sha256,fixture.assets[assetName].sha256);assert.equal(result.bytes,fixture.assets[assetName].bytes);delete result.buffer;return result;
    });
    await check('SP7 restored: positive download and QR still pass',positive);
    const constraints=(await query('SELECT COUNT(*) n FROM (SELECT is_disabled,is_not_trusted FROM sys.foreign_keys UNION ALL SELECT is_disabled,is_not_trusted FROM sys.check_constraints)c WHERE is_disabled=1 OR is_not_trusted=1')).recordset[0].n;
    assert.equal(constraints,0);report.constraintsTrusted=true;report.fixtureRestored=true;
  } finally {
    for(const cookie of cookies){const response=await fetch(base+'/api/auth/logout',{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json'},body:'{}'});assert.equal(response.status,200);}
    for(const account of Object.values(fixture.accounts))await query("UPDATE dbo.users SET status='locked' WHERE user_id=@id AND email=@email AND display_name=N'QA Print Local'",{id:account.id,email:account.email});
    report.qaSessionsLoggedOut=true;report.qaAccountsLocked=true;
    if(process.env.ADMIN_PRINT_SP7_REPORT)fs.writeFileSync(process.env.ADMIN_PRINT_SP7_REPORT,JSON.stringify(report,null,2)+'\n');
  }
  console.log(JSON.stringify({cases:report.cases,total:report.cases.length,failed:report.cases.filter(c=>c.outcome==='FAIL').length},null,2));
  assert.ok(report.cases.every(c=>c.outcome==='PASS'),'All live SP7 and regression cases must pass');
  return report;
}
module.exports={run};
if(require.main===module)run().catch(error=>{console.error(error.code||error.name,error.message);process.exitCode=1;}).finally(closePool);
