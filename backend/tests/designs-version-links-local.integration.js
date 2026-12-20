// Ca hồi quy SQL chạy theo yêu cầu trên PR69Schema riêng đã có các migration 015, 021, 017, 026, 027.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const db=require('../src/config/database');
const versions=require('../src/models/designs/version.model');
for(const failedLink of [null,'source','sticker'])test('real SQL owned source/sticker links '+(failedLink?'rollback after '+failedLink+' failure':'persist together then rollback'),async t=>{
 t.after(()=>db.closePool());
 assert.equal(process.env.SQL_SERVER,'127.0.0.1');assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR69Schema_[a-f0-9]{8}$/);
 const pool=await db.getPool();
 const identity=(await pool.request().query('SELECT DB_NAME() db,CONVERT(INT,SERVERPROPERTY(\'EngineEdition\')) edition')).recordset[0];
 assert.equal(identity.db,process.env.SQL_DATABASE);assert.equal(identity.edition,4);
 const tx=new db.sql.Transaction(pool);await tx.begin();let ids,version;
 try{
  const key=randomUUID().replaceAll('-','');
  ids=(await new db.sql.Request(tx).input('key',db.sql.VarChar(32),key).query(`
   DECLARE @u INT,@f INT,@d INT,@a INT;
   INSERT users(email,password_hash,display_name,role,status) VALUES('qa-pr69-'+@key+'@example.test','no-login',N'PR69 synthetic','customer','active'); SET @u=SCOPE_IDENTITY();
   INSERT files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status) VALUES(@u,'source','pr69-'+@key,'image/png',100,1,1,'ready'); SET @f=SCOPE_IDENTITY();
   INSERT designs(user_id,product_id) VALUES(@u,1); SET @d=SCOPE_IDENTITY();
   INSERT assets(code,type,name,file_id,public_path,source_url,license_source,license_status,is_active)
   VALUES('PR69_'+@key,'sticker',N'Synthetic test sticker',NULL,'assets/studio/stickers/test.svg','https://example.test/fixture',N'Synthetic owned fixture','confirmed',1); SET @a=SCOPE_IDENTITY();
   SELECT @u user_id,@f file_id,@d design_id,@a asset_id,(SELECT TOP(1) template_id FROM templates WHERE template_code='TPL-PS-01') template_id;
  `)).recordset[0];
  let hook;
  if(failedLink){
   const query=db.sql.Request.prototype.query;
   hook=t.mock.method(db.sql.Request.prototype,'query',function(text,...args){
    if(text.includes(failedLink==='source'?'INSERT INTO dbo.design_version_files':'INSERT INTO dbo.design_version_assets'))return query.call(this,"THROW 52910,'PR69 forced link failure',1;");
    return query.call(this,text,...args);
   });
  }
  const config=JSON.stringify({source_images:[{file_id:ids.file_id,slot_index:1,filter:'none'}],text_layers:[],sticker_layers:[{asset_id:ids.asset_id}]});
  const save=()=>versions.insertVersion({designId:ids.design_id,userId:ids.user_id,versionNo:1,templateId:ids.template_id,physicalSize:'5x15',canvasConfigJson:config,previewFileId:null,printFileId:null},tx);
  if(failedLink) await assert.rejects(save(),error=>error.code==='DESIGN_STORAGE_UNAVAILABLE');
  else{
   version=await save();
   const rows=(await new db.sql.Request(tx).input('id',db.sql.Int,version.version_id).query('SELECT user_id,file_id FROM design_version_files WHERE version_id=@id; SELECT asset_id FROM design_version_assets WHERE version_id=@id;')).recordsets;
   assert.deepEqual(rows[0],[{user_id:ids.user_id,file_id:ids.file_id}]);assert.deepEqual(rows[1],[{asset_id:ids.asset_id}]);
  }
  hook?.mock.restore();
 }finally{await tx.rollback().catch(()=>{});}
 const remaining=(await pool.request().input('id',db.sql.Int,ids.design_id).query('SELECT COUNT(*) count FROM designs WHERE design_id=@id; SELECT COUNT(*) count FROM design_versions WHERE design_id=@id; SELECT COUNT(*) count FROM design_version_files WHERE design_id=@id;')).recordsets;
 assert.ok(remaining.every(set=>set[0].count===0),'No partial design/version/source rows may survive rollback');
});
