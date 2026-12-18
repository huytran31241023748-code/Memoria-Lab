const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const db = require('../src/config/database');
const session = require('../src/models/payments/db-session.model');
const versions = require('../src/models/designs/version.model');
const assets = require('../src/models/assets/asset.model');

test('font upload, background references, history, mapping, rollback and legacy repair on isolated SQL Express', async t => {
  assert.equal(process.env.SQL_SERVER,'127.0.0.1');
  assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR69Integration_[a-f0-9]{8}$/);
  const pool = await db.getPool();
  t.after(()=>db.closePool());
  const identity = (await pool.request().query("SELECT DB_NAME() db, CONVERT(int,SERVERPROPERTY('EngineEdition')) edition")).recordset[0];
  assert.deepEqual(identity,{db:process.env.SQL_DATABASE,edition:4});
  const tx = new db.sql.Transaction(pool);
  await tx.begin();
  let rolledBack=false;
  tx.on('rollback',()=>{rolledBack=true;});
  const query = sql => new db.sql.Request(tx).batch(sql);
  let data;
  try {
    const row = (await query(`
      DECLARE @key varchar(36)=LOWER(CONVERT(varchar(36),NEWID())), @u int, @f int, @d int, @a int;
      INSERT users(email,password_hash,display_name,role,status)
        VALUES(@key+'@example.test','no-login','QA background','customer','active');
      SET @u=SCOPE_IDENTITY();
      INSERT designs(user_id,product_id) VALUES(@u,1);
      SET @d=SCOPE_IDENTITY();
      INSERT files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
        VALUES(@u,'studio_asset','studio/assets/'+@key+'.png','image/png',100,1,1,'ready');
      SET @f=SCOPE_IDENTITY();
      INSERT assets(code,type,name,file_id,license_source,license_status,is_active)
        VALUES(@key,'background','QA uploaded',@f,'QA','confirmed',1);
      SET @a=SCOPE_IDENTITY();
      INSERT assets(code,type,name,public_path,license_source,license_status,is_active)
        VALUES('static'+@key,'background','QA static','assets/studio/'+@key+'.png','QA','confirmed',1);
      SELECT @u userId,@d designId,@a assetId,@f fileId,@key code,CONVERT(int,SCOPE_IDENTITY()) staticId,
        (SELECT template_id FROM templates WHERE template_code='TPL-PS-01' AND template_version=1) templateId;
    `)).recordset[0];
    data = row;
    let versionNo=0;
    const url='/api/assets/asset/'+row.assetId+'/media';
    const save = (value,type='image') => versions.insertVersion({
      ...row,versionNo:++versionNo,physicalSize:'5x15',previewFileId:null,printFileId:null,
      canvasConfigJson:JSON.stringify({background:{type,value}})
    },tx);
    const uploaded=await save(url);
    const local=await save('/assets/studio/'+row.code+'.png');
    await save('#FFFFFF','color');
    const history = async () => (await query(`SELECT h.asset_id FROM design_version_assets h JOIN design_versions v
      ON v.version_id=h.version_id WHERE v.design_id=${row.designId} ORDER BY v.version_no`)).recordset.map(r=>r.asset_id);
    assert.deepEqual(await history(),[row.assetId,row.staticId]);
    const original=await versions.findVersionByPair({designId:row.designId,versionId:uploaded.version_id},tx);
    assert.equal(JSON.parse(original.canvas_config_json).background.value,url);
    const repair=fs.readFileSync(path.join(__dirname,'../database/migrations/studio-background-links-backfill.sql'),'utf8');
    await query('DELETE FROM design_version_assets WHERE version_id='+local.version_id);
    await query(repair);
    await query(`INSERT assets(code,type,name,public_path,license_source,license_status,is_active)
      SELECT 'dupe'+code,type,name,public_path,license_source,license_status,is_active FROM assets WHERE asset_id=${row.staticId}`);
    await query(repair.replace('@apply bit = 0','@apply bit = 1'));
    assert.deepEqual(await history(),[row.assetId]);
    await query(`DELETE FROM assets WHERE code='dupestatic${row.code}'`);
    assert.deepEqual(await history(),[row.assetId]);
    for(let pass=0;pass<2;pass++) await query(repair.replace('@apply bit = 0','@apply bit = 1'));
    assert.deepEqual(await history(),[row.assetId,row.staticId]);
    // Giữ các thao tác ghi của Admin trong giao dịch dữ liệu thử.
    t.mock.method(session,'runInTransaction',(_,work)=>work(tx));
    const old=await assets.detail('asset',row.assetId,tx);
    const input={kind:'asset',type:'background',code:row.code,id:row.assetId,expectedUpdatedAt:old.updated_at,
      name:'New name',licenseSource:'QA',licenseStatus:'confirmed',isActive:true,products:[]};
    assert.ok((await assets.write({...input,fileId:row.fileId+1})).fileInHistory);
    await assets.write({...input,fileId:null});
    const renamed=await assets.detail('asset',row.assetId,tx);
    assert.equal(renamed.file_id,row.fileId);
    assert.equal(renamed.name,'New name');
    await query(`INSERT asset_products(asset_id,product_id,component_no) VALUES(${row.assetId},8,2)`);
    await assert.rejects(save(url),{code:'BACKGROUND_UNAVAILABLE'});
    const combo = (await query(`
      DECLARE @group int;
      INSERT combo_groups(user_id) VALUES(${row.userId});
      SET @group=SCOPE_IDENTITY();
      INSERT designs(user_id,product_id,combo_group_id) VALUES(${row.userId},8,@group),(${row.userId},8,@group);
      SELECT design_id FROM designs WHERE combo_group_id=@group ORDER BY design_id;
      SELECT tp.component_no,t.template_id,t.physical_size FROM template_products tp
        JOIN templates t ON tp.template_id=t.template_id
        WHERE tp.product_id=8 AND t.template_code IN ('TPL-PS-01','TPL-FR-01') ORDER BY tp.component_no;
      INSERT asset_products(asset_id,product_id,component_no) VALUES(${row.staticId},8,1);
    `)).recordsets;
    const savePart = (part, value) => versions.insertVersion({
      userId:row.userId, designId:combo[0][part].design_id, versionNo:1,
      templateId:combo[1][part].template_id, physicalSize:combo[1][part].physical_size,
      canvasConfigJson:JSON.stringify({background:{type:'image',value}})
    },tx);
    const strip=await savePart(0,'/assets/studio/'+row.code+'.png');
    const frame=await savePart(1,url);
    const parts=await query(`SELECT asset_id FROM design_version_assets
      WHERE version_id IN (${strip.version_id},${frame.version_id}) ORDER BY version_id`);
    assert.deepEqual(parts.recordset.map(part=>part.asset_id),[row.staticId,row.assetId]);
    await query(`UPDATE assets SET is_active=0 WHERE asset_id=${row.assetId};
      DELETE asset_products WHERE asset_id=${row.assetId};`);
    await assert.rejects(save(url),{code:'BACKGROUND_UNAVAILABLE'});
    const retired=await assets.detail('asset',row.assetId,tx);
    assert.ok(retired.in_history && !retired.is_active);
    assert.equal(retired.file_id,row.fileId);
    // Kiểm tra bộ xử lý tải phông TTF thật. Lưu tệp trong bộ nhớ và giữ thao tác SQL trong giao dịch thử.
    const media = require('../src/controllers/assets/media.controller');
    const storage = require('../src/services/uploads/r2-storage.service');
    const bytes = fs.readFileSync(path.join(__dirname,'../../assets/studio/fonts/BeVietnamPro-Regular.ttf'));
    const objects = new Map();
    t.mock.method(storage,'putObject',async ({storageKey,buffer})=>objects.set(storageKey,buffer));
    t.mock.method(storage,'deleteObject',async ({storageKey})=>objects.delete(storageKey));
    t.mock.method(storage,'readObjectStream',async ({storageKey})=>{
      const buffer=objects.get(storageKey);
      return {contentLength:buffer.length,body:{pipe:res=>res.end(buffer)}};
    });
    t.mock.method(db,'getPool',async()=>({request:()=>new db.sql.Request(tx)}));
    const detail=assets.detail;
    t.mock.method(assets,'detail',(kind,id)=>detail(kind,id,tx));
    let uploadedId;
    await media.upload({user:{id:row.userId},headers:{'content-type':'font/ttf'},body:bytes},{
      status(code){assert.equal(code,201);return this;},
      json(payload){uploadedId=payload.data.file_id;}
    });
    assert.ok(Number.isInteger(uploadedId));
    const font = (await query(`
      DECLARE @fontFile int=${uploadedId};
      INSERT assets(code,type,name,file_id,license_source,license_status,is_active)
        VALUES('font${row.code}','font','QA uploaded font',@fontFile,'QA','confirmed',1);
      SELECT CONVERT(int,SCOPE_IDENTITY()) id,@fontFile fileId;`)).recordset[0];
    const family = 'MLFont_'+font.id+'_'+font.fileId;
    const saveFont = (name,designId=row.designId) => versions.insertVersion({
      ...row,designId,versionNo:++versionNo,physicalSize:'5x15',previewFileId:null,printFileId:null,
      canvasConfigJson:JSON.stringify({text_layers:[{font_family:name},{font_family:name}]})
    },tx);
    const saved = await saveFont(family);
    const fontRow = await assets.detail('asset',font.id,tx);
    assert.ok(fontRow.in_history);
    const change = {...input,type:'font',code:'font'+row.code,id:font.id,expectedUpdatedAt:fontRow.updated_at};
    assert.ok((await assets.write({...change,fileId:row.fileId})).fileInHistory);
    await assets.write({...change,fileId:null,isActive:false});
    const disabled = await assets.detail('asset',font.id,tx);
    assert.equal(disabled.name,'New name');
    assert.equal(disabled.file_id,font.fileId);
    assert.ok(!disabled.is_active && disabled.in_history);
    const reopened = await versions.findVersionByPair({designId:row.designId,versionId:saved.version_id},tx);
    assert.equal(JSON.parse(reopened.canvas_config_json).text_layers[0].font_family,family);
    let served;
    await media.media({params:{kind:'asset',id:String(font.id)},query:{font_file_id:String(font.fileId)}},
      {set(){},end(buffer){served=buffer;}});
    assert.deepEqual(served,bytes);
    await saveFont(family);
    await assert.rejects(saveFont('MLFont_'+font.id+'_'+row.fileId),{code:'FONT_UNAVAILABLE'});
    const fresh = (await query('INSERT designs(user_id,product_id) OUTPUT inserted.design_id VALUES('+row.userId+',1)')).recordset[0];
    await assert.rejects(saveFont(family,fresh.design_id),{code:'FONT_UNAVAILABLE'});
    const realQuery=db.sql.Request.prototype.query;
    t.mock.method(db.sql.Request.prototype,'query',function(sql,...args){
      if(sql.includes('candidates AS')) return realQuery.call(this,"THROW 52911,'Forced failure',1;");
      return realQuery.call(this,sql,...args);
    });
    await assert.rejects(save(url),{code:'DESIGN_STORAGE_UNAVAILABLE'});
  } finally {
    if (!rolledBack) await tx.rollback();
  }
  const remaining=await pool.request().input('id',db.sql.Int,data.designId)
    .query('SELECT version_id FROM design_versions WHERE design_id=@id');
  assert.equal(remaining.recordset.length,0);
});
