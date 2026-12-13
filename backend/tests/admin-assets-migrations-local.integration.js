// Opt-in: isolated PR69Schema clone only; applies/reruns the proposed deployment migrations.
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
  for(const file of ['023-admin-studio-assets.sql','024-admin-studio-asset-media.sql'])await pool.request().query(fs.readFileSync(path.join(__dirname,'../database/migrations',file),'utf8'));
  assert.deepEqual(await snapshot(),before);
 }
 const tx=new db.sql.Transaction(pool);await tx.begin();
 try{
  const created=(await new db.sql.Request(tx).input('code',db.sql.VarChar(64),'PR69_PENDING_'+randomUUID().replaceAll('-','')).query("INSERT templates(template_code,template_version,name,physical_size,config_json,is_active) OUTPUT INSERTED.license_status VALUES(@code,1,N'Synthetic pending template','5x15',N'{}',1);")).recordset[0];
  assert.equal(created.license_status,'pending');
 }finally{await tx.rollback();}
 const untrusted=(await pool.request().query('SELECT COUNT(*) count FROM sys.check_constraints WHERE is_disabled=1 OR is_not_trusted=1;')).recordset[0].count;
 assert.equal(untrusted,0);
});
