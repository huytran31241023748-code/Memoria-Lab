// Chỉ chạy khi chủ động bật trên bản sao PR69Schema riêng để áp dụng và kiểm tra chạy lại migration triển khai.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const db=require('../src/config/database');
test('official Assets migrations preserve Studio versions/config/mapping, stay pending, and rerun safely',async t=>{
 t.after(()=>db.closePool());
 assert.equal(process.env.SQL_SERVER,'127.0.0.1');assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR69Schema_[a-f0-9]{8}$/);
 const pool=await db.getPool();
 const identity=(await pool.request().query("SELECT DB_NAME() db,CONVERT(INT,SERVERPROPERTY('EngineEdition')) edition")).recordset[0];
 assert.equal(identity.db,process.env.SQL_DATABASE);assert.equal(identity.edition,4);
 const snapshot=async()=>(await pool.request().query('SELECT template_id,template_code,template_version,name,physical_size,config_json,is_active FROM templates ORDER BY template_id; SELECT template_id,product_id,component_no FROM template_products ORDER BY template_id,product_id,component_no;')).recordsets;
 const before=await snapshot();
 for(let attempt=0;attempt<2;attempt++){
  for(const file of ['026-admin-studio-assets.sql','027-admin-studio-asset-media.sql'])await pool.request().query(fs.readFileSync(path.join(__dirname,'../database/migrations',file),'utf8'));
  assert.deepEqual(await snapshot(),before);
 }
 const tx=new db.sql.Transaction(pool);await tx.begin();
 try{
  const created=(await new db.sql.Request(tx).input('code',db.sql.VarChar(64),'PR69_PENDING_'+randomUUID().replaceAll('-','')).query("INSERT templates(template_code,template_version,name,physical_size,config_json,is_active) OUTPUT INSERTED.license_status VALUES(@code,1,N'Synthetic pending template','5x15',N'{}',1);")).recordset[0];
  assert.equal(created.license_status,'pending');
 }finally{await tx.rollback();}
 const approval = fs.readFileSync(path.join(__dirname,'../database/migrations/028-studio-approved-template-versions.sql'),'utf8');
 const rollout = new db.sql.Transaction(pool);
 await rollout.begin();
 try {
   await new db.sql.Request(rollout).query("UPDATE dbo.templates SET license_status='pending' WHERE template_code='TPL-PS-01' AND template_version=1");
   for (let run=0; run<2; run++) await new db.sql.Request(rollout).batch(approval);
   const templates = (await new db.sql.Request(rollout).query("SELECT template_code,template_version,license_status FROM dbo.templates WHERE template_code LIKE 'TPL-%'")).recordset;
   for (const code of ['PS-01','PS-02','PC-01','FR-01','CD-01','SB-01','QR-01']) {
     const version = code === 'SB-01' ? 2 : 1;
     assert.equal(templates.find(row => row.template_code === 'TPL-'+code && row.template_version === version)?.license_status,'confirmed');
   }
   assert.equal(templates.find(row => row.template_code === 'TPL-SB-01' && row.template_version === 1)?.license_status,'pending');
 } finally {
   await rollout.rollback();
 }
 const untrusted=(await pool.request().query('SELECT COUNT(*) count FROM sys.check_constraints WHERE is_disabled=1 OR is_not_trusted=1;')).recordset[0].count;
 assert.equal(untrusted,0);
});
