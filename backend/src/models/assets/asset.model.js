// Truy vấn mẫu và tài nguyên Studio, đồng thời bảo vệ những phiên bản đã được thiết kế tham chiếu.
const db = require('../payments/db-session.model');

const union = `SELECT 'template' type,t.template_id id,t.template_code code,t.name,t.is_active,t.license_status,t.updated_at,
 t.preview_path public_path,t.preview_file_id file_id,t.template_version,t.physical_size,t.source_url,t.license_source,
 CAST(CASE WHEN EXISTS(SELECT 1 FROM dbo.design_versions v WHERE v.template_id=t.template_id) THEN 1 ELSE 0 END AS BIT) in_history
 FROM dbo.templates t UNION ALL
 SELECT a.type,a.asset_id,a.code,a.name,a.is_active,a.license_status,a.updated_at,
 a.public_path,a.file_id,NULL,NULL,a.source_url,a.license_source,
 CAST(CASE WHEN EXISTS(SELECT 1 FROM dbo.design_version_assets v WHERE v.asset_id=a.asset_id) THEN 1 ELSE 0 END AS BIT)
 FROM dbo.assets a`;

async function list(input) {
 const q=await db.createRequest();
 q.input('search',db.sql.NVarChar(200),input.search||'').input('type',db.sql.VarChar(20),input.type)
  .input('status',db.sql.VarChar(16),input.status).input('product',db.sql.Int,input.productId)
  .input('public',db.sql.Bit,input.publicOnly).input('offset',db.sql.Int,(input.page-1)*input.pageSize)
  .input('limit',db.sql.Int,input.pageSize);
 const where=`WHERE (@type IS NULL OR r.type=@type) AND (@status IS NULL
  OR (@status='active' AND r.is_active=1) OR (@status='inactive' AND r.is_active=0))
  AND (@search=N'' OR CHARINDEX(@search COLLATE Latin1_General_100_CI_AI,r.name COLLATE Latin1_General_100_CI_AI)>0
   OR CHARINDEX(@search COLLATE Latin1_General_100_CI_AI,r.code COLLATE Latin1_General_100_CI_AI)>0)
  AND (@public=0 OR (r.is_active=1 AND r.license_status='confirmed' AND
   ((r.file_id IS NULL AND r.public_path IS NOT NULL) OR EXISTS(SELECT 1 FROM dbo.files f WHERE f.file_id=r.file_id
     AND f.purpose='studio_asset' AND f.status='ready' AND f.deleted_at IS NULL))))
  AND (@product IS NULL OR (r.type='template' AND EXISTS(SELECT 1 FROM dbo.template_products p WHERE p.template_id=r.id AND p.product_id=@product))
   OR (r.type<>'template' AND (NOT EXISTS(SELECT 1 FROM dbo.asset_products p WHERE p.asset_id=r.id)
     OR EXISTS(SELECT 1 FROM dbo.asset_products p WHERE p.asset_id=r.id AND p.product_id=@product))))`;
 // Danh sách và tổng lọc dùng cùng điều kiện; ba thẻ thống kê lấy toàn kho, độc lập bộ lọc.
 const {recordsets}=await q.query(`WITH r AS (${union}) SELECT r.*,
  CASE WHEN r.type='template' THEN (SELECT STRING_AGG(CONCAT('SP',p.product_id,':',p.component_no),', ')
    FROM dbo.template_products p WHERE p.template_id=r.id)
   ELSE (SELECT STRING_AGG(CONCAT('SP',p.product_id,':',p.component_no),', ')
    FROM dbo.asset_products p WHERE p.asset_id=r.id) END product_labels
  FROM r ${where}
  ORDER BY updated_at DESC,id DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
  WITH r AS (${union}) SELECT COUNT(*) total FROM r ${where};
  WITH r AS (${union}) SELECT COUNT(*) total,SUM(CASE WHEN is_active=1 THEN 1 ELSE 0 END) active,
  SUM(CASE WHEN is_active=0 THEN 1 ELSE 0 END) inactive FROM r;`);
 return {items:recordsets[0],total:recordsets[1][0].total,summary:recordsets[2][0],page:input.page,page_size:input.pageSize};
}

async function detail(kind,id,transaction,lock=false) {
 const q=await db.createRequest(transaction);q.input('id',db.sql.Int,id);
 const table=kind==='template'?'templates':'assets',key=kind==='template'?'template_id':'asset_id';
 const join=kind==='template'?'template_products':'asset_products';
 const history=kind==='template'?'design_versions':'design_version_assets';
 const historyKey=kind==='template'?'template_id':'asset_id';
 const {recordsets}=await q.query(`SELECT x.*,CAST(CASE WHEN EXISTS(SELECT 1 FROM dbo.${history} h ${lock?'WITH (HOLDLOCK)':''} WHERE h.${historyKey}=x.${key}) THEN 1 ELSE 0 END AS BIT) in_history
  FROM dbo.${table} x ${lock?'WITH (UPDLOCK,HOLDLOCK)':''} WHERE x.${key}=@id;
  SELECT m.product_id,m.component_no,p.name product_name FROM dbo.${join} m JOIN dbo.products p ON p.product_id=m.product_id
  WHERE m.${key}=@id ORDER BY m.product_id,m.component_no;`);
 return recordsets[0][0]?{...recordsets[0][0],type:kind==='template'?'template':recordsets[0][0].type,products:recordsets[1]}:null;
}

async function mappingsValid(products,transaction) {
 if(!products.length)return true;
 const q=await db.createRequest(transaction);q.input('json',db.sql.NVarChar(db.sql.MAX),JSON.stringify(products));
 const {recordset}=await q.query(`SELECT COUNT(*) n FROM OPENJSON(@json) WITH(product_id INT,component_no TINYINT) j
 JOIN dbo.product_components c ON c.product_id=j.product_id AND c.component_no=j.component_no;`);
 return recordset[0].n===products.length;
}

// Chỉ đổi cấu hình, khổ hoặc mapping mới tạo phiên bản mẫu; đổi nhãn không làm tăng phiên bản.
function templateChanged(old,data) {
 const oldConfig=JSON.stringify(JSON.parse(old.config_json));
 const newConfig=JSON.stringify(JSON.parse(data.configJson));
 const mappings=items=>JSON.stringify(items.map(p=>`${p.product_id}:${p.component_no}`).sort());
 return oldConfig!==newConfig||data.physicalSize!==old.physical_size||
  mappings(data.products)!==mappings(old.products);
}

async function write(data) {
 return db.runInTransaction(null,async tx=>{
  const old=data.id?await detail(data.kind,data.id,tx,true):null;
  if(data.id&&!old)return {missing:true};
  if(old&&new Date(old.updated_at).getTime()!==new Date(data.expectedUpdatedAt).getTime())return {conflict:true};
  if(old&&data.kind==='template'&&data.templateVersion!==old.template_version)return {conflict:true};
  // File đã được thiết kế tham chiếu phải giữ nguyên; muốn dùng file khác cần tạo tài nguyên mới.
  if(old&&data.kind==='asset'&&old.in_history&&data.fileId&&data.fileId!==old.file_id)
   return {fileInHistory:true};
  if(!await mappingsValid(data.products,tx))return {mappingInvalid:true};
  const q=await db.createRequest(tx);
  q.input('id',db.sql.Int,data.id).input('code',db.sql.VarChar(64),data.code)
   .input('name',db.sql.NVarChar(200),data.name).input('type',db.sql.VarChar(20),data.type)
   .input('file',db.sql.Int,data.fileId).input('source',db.sql.NVarChar(1000),data.sourceUrl)
   .input('license',db.sql.NVarChar(1000),data.licenseSource).input('licenseStatus',db.sql.VarChar(16),data.licenseStatus)
   .input('active',db.sql.Bit,data.isActive).input('requestId',db.sql.UniqueIdentifier,data.requestId)
   .input('size',db.sql.VarChar(20),data.physicalSize).input('config',db.sql.NVarChar(db.sql.MAX),data.configJson);
  let created=false,version=data.templateVersion;
  if(data.kind==='template'){
   const changed=old&&templateChanged(old,data);
   if(changed&&!data.fileId)return {fileRequired:true};
   // Khóa các phiên bản cùng mã trước khi lấy MAX + 1 để tránh hai lượt lưu cấp trùng phiên bản.
   if(changed){
    const v=await db.createRequest(tx);v.input('code',db.sql.VarChar(64),data.code);
    version=(await v.query('SELECT MAX(template_version) n FROM dbo.templates WITH (UPDLOCK,HOLDLOCK) WHERE template_code=@code')).recordset[0].n+1;
   }
   q.input('version',db.sql.Int,version);
   let result;
   if(!old||changed){
    result=await q.query(`IF EXISTS(SELECT 1 FROM dbo.templates WHERE create_request_id=@requestId)
     SELECT template_id id,CAST(0 AS BIT) created FROM dbo.templates WHERE create_request_id=@requestId;
     ELSE BEGIN INSERT dbo.templates(template_code,template_version,name,physical_size,config_json,preview_file_id,is_active,source_url,license_source,license_status,create_request_id)
     OUTPUT INSERTED.template_id id,CAST(1 AS BIT) created VALUES(@code,@version,@name,@size,@config,@file,@active,@source,@license,@licenseStatus,@requestId); END;`);
   }else result=await q.query(`UPDATE dbo.templates SET name=@name,preview_file_id=COALESCE(@file,preview_file_id),is_active=@active,
     source_url=@source,license_source=@license,license_status=@licenseStatus,updated_at=SYSUTCDATETIME()
     OUTPUT INSERTED.template_id id,CAST(0 AS BIT) created WHERE template_id=@id;`);
   const row=result.recordset[0];created=Boolean(row.created);
   if(created){
    const m=await db.createRequest(tx);m.input('id',db.sql.Int,row.id).input('json',db.sql.NVarChar(db.sql.MAX),JSON.stringify(data.products));
    await m.query(`INSERT dbo.template_products(template_id,product_id,component_no)
     SELECT @id,product_id,component_no FROM OPENJSON(@json) WITH(product_id INT,component_no TINYINT);`);
    if(changed){const off=await db.createRequest(tx);off.input('id',db.sql.Int,old.template_id);
     await off.query('UPDATE dbo.templates SET is_active=0,updated_at=SYSUTCDATETIME() WHERE template_id=@id;');}
   }
   return {id:row.id,version,created};
  }
  let result;
  if(!old)result=await q.query(`IF EXISTS(SELECT 1 FROM dbo.assets WHERE create_request_id=@requestId)
   SELECT asset_id id,CAST(0 AS BIT) created FROM dbo.assets WHERE create_request_id=@requestId;
   ELSE BEGIN INSERT dbo.assets(code,type,name,file_id,license_source,license_status,source_url,is_active,create_request_id)
   OUTPUT INSERTED.asset_id id,CAST(1 AS BIT) created VALUES(@code,@type,@name,@file,@license,@licenseStatus,@source,@active,@requestId); END;`);
  else result=await q.query(`UPDATE dbo.assets SET name=@name,file_id=COALESCE(@file,file_id),license_source=@license,
   license_status=@licenseStatus,source_url=@source,is_active=@active,updated_at=SYSUTCDATETIME()
   OUTPUT INSERTED.asset_id id,CAST(0 AS BIT) created WHERE asset_id=@id;`);
  const row=result.recordset[0];created=Boolean(row.created);
  if(created){const m=await db.createRequest(tx);m.input('id',db.sql.Int,row.id).input('json',db.sql.NVarChar(db.sql.MAX),JSON.stringify(data.products));
   await m.query(`INSERT dbo.asset_products(asset_id,product_id,component_no)
    SELECT @id,product_id,component_no FROM OPENJSON(@json) WITH(product_id INT,component_no TINYINT);`);}
  else if(old&&JSON.stringify(data.products.map(p=>[p.product_id,p.component_no]))!==JSON.stringify(old.products.map(p=>[p.product_id,p.component_no]))){
   const m=await db.createRequest(tx);m.input('id',db.sql.Int,row.id).input('json',db.sql.NVarChar(db.sql.MAX),JSON.stringify(data.products));
   await m.query(`DELETE dbo.asset_products WHERE asset_id=@id;
    INSERT dbo.asset_products(asset_id,product_id,component_no)
    SELECT @id,product_id,component_no FROM OPENJSON(@json) WITH(product_id INT,component_no TINYINT);`);
  }
  return {id:row.id,created};
 });
}

async function setActive(kind,id,active){
 const table=kind==='template'?'templates':'assets',key=kind==='template'?'template_id':'asset_id';
 const q=await db.createRequest();q.input('id',db.sql.Int,id).input('active',db.sql.Bit,active);
 const {recordset}=await q.query(`UPDATE dbo.${table} SET is_active=@active,updated_at=SYSUTCDATETIME()
 OUTPUT INSERTED.${key} id,INSERTED.is_active WHERE ${key}=@id AND is_active<>@active;`);
 return recordset[0]||await detail(kind,id);
}

async function findHistoricalSticker(code){
 const q=await db.createRequest();q.input('code',db.sql.VarChar(64),code);
 const {recordset}=await q.query(`SELECT a.asset_id id,a.code,a.name,a.type,a.public_path,a.file_id,a.is_active
 FROM dbo.assets a WHERE a.code=@code AND a.type='sticker' AND a.license_status='confirmed'
 AND (a.is_active=1 OR EXISTS(SELECT 1 FROM dbo.design_version_assets v WHERE v.asset_id=a.asset_id));`);
 return recordset[0]||null;
}

module.exports={list,detail,write,setActive,findHistoricalSticker,templateChanged};
