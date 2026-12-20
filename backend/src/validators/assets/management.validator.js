// Chuẩn hóa bộ lọc và dữ liệu tài nguyên; kiểm tra license, quy cách mẫu và mốc cập nhật trước khi ghi.
const {AppError}=require('../../utils/app-error');
const fail=(code,message)=>{throw new AppError(400,code,message);};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function list(query={}){
 const keys=['search','type','status','product_id','page','page_size'];
 if(Object.keys(query).some(k=>!keys.includes(k)))fail('ASSET_FILTER_INVALID','Bộ lọc không hợp lệ.');
 const page=Number(query.page??1),pageSize=Number(query.page_size??10),productId=query.product_id===undefined?null:Number(query.product_id);
 if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>50||
  (productId!==null&&(!Number.isSafeInteger(productId)||productId<1)))fail('ASSET_FILTER_INVALID','Trang hoặc sản phẩm không hợp lệ.');
 const type=query.type||null,status=query.status||null,search=String(query.search||'').trim();
 if((type&&!['template','sticker','background','font'].includes(type))||
  (status&&!['active','inactive'].includes(status))||search.length>200)fail('ASSET_FILTER_INVALID','Bộ lọc không hợp lệ.');
 return {page,pageSize,productId,type,status,search};
}
function id(params={}){
 const kind=params.kind,value=Number(params.id);
 if(!['template','asset'].includes(kind)||!Number.isSafeInteger(value)||value<1)fail('ASSET_ID_INVALID','Mã tài nguyên không hợp lệ.');
 return {kind,id:value};
}
function write(body={},params={}){
 if(!body||typeof body!=='object'||Array.isArray(body))fail('ASSET_INPUT_INVALID','Dữ liệu không hợp lệ.');
 const keys=['code','name','type','file_id','source_url','license_source','license_status','is_active','request_id',
  'products','physical_size','config_json','template_version','expected_updated_at'];
 if(Object.keys(body).some(k=>!keys.includes(k)))fail('ASSET_INPUT_INVALID','Trường dữ liệu không hợp lệ.');
 const kind=params.kind||(body.type==='template'?'template':'asset'),resourceId=params.id?Number(params.id):null,type=body.type;
 if(!['template','sticker','background','font'].includes(type)||((kind==='template')!==(type==='template')))
  fail('ASSET_TYPE_INVALID','Loại tài nguyên không hợp lệ.');
 const code=String(body.code||'').trim(),name=String(body.name||'').trim();
 if(!/^[A-Za-z0-9_-]{2,64}$/.test(code)||name.length<2||name.length>200)fail('ASSET_INPUT_INVALID','Mã hoặc tên không hợp lệ.');
 const requestId=body.request_id;
 if(!uuid.test(requestId||''))fail('ASSET_REQUEST_ID_INVALID','Mã yêu cầu không hợp lệ.');
 const fileId=body.file_id==null?null:Number(body.file_id);
 if(fileId!==null&&(!Number.isSafeInteger(fileId)||fileId<1))fail('ASSET_FILE_INVALID','File không hợp lệ.');
 const sourceUrl=String(body.source_url||'').trim(),licenseSource=String(body.license_source||'').trim();
 if(sourceUrl.length>1000||licenseSource.length>1000||
  (sourceUrl&&(!/^https:\/\//.test(sourceUrl)||!URL.canParse(sourceUrl))))fail('ASSET_SOURCE_INVALID','Nguồn không hợp lệ.');
 const licenseStatus=body.license_status||'pending';
 if(!['pending','confirmed','rejected'].includes(licenseStatus))fail('ASSET_LICENSE_INVALID','Trạng thái license không hợp lệ.');
 if(licenseStatus==='confirmed'&&(!sourceUrl||!licenseSource))fail('ASSET_LICENSE_INCOMPLETE','Cần nguồn và thông tin license.');
 const isActive=body.is_active===true;
 if(body.is_active!==undefined&&typeof body.is_active!=='boolean')fail('ASSET_INPUT_INVALID','Trạng thái không hợp lệ.');
 if(isActive&&licenseStatus!=='confirmed')fail('ASSET_LICENSE_INCOMPLETE','Chỉ công bố tài nguyên có license đã xác nhận.');
 const products=body.products??[];
 if(!Array.isArray(products)||products.length>32||new Set(products.map(p=>`${p?.product_id}:${p?.component_no}`)).size!==products.length||
  products.some(p=>!Number.isSafeInteger(p?.product_id)||p.product_id<1||!Number.isSafeInteger(p?.component_no)||p.component_no<1))
  fail('ASSET_MAPPING_INVALID','Mapping sản phẩm không hợp lệ.');
 const physicalSize=body.physical_size||null,templateVersion=body.template_version==null?null:Number(body.template_version);
 let configJson=null;
 if(kind==='template'){
  if(!['5x15','10x15','A5'].includes(physicalSize)||!Number.isSafeInteger(templateVersion)||templateVersion<1||!products.length)
   fail('ASSET_TEMPLATE_INVALID','Khổ, phiên bản hoặc mapping mẫu không hợp lệ.');
  try{
   const c=typeof body.config_json==='string'?JSON.parse(body.config_json):body.config_json;
   if(!c||!Array.isArray(c.source_images)||!Array.isArray(c.image_transforms)||!Array.isArray(c.locked_zones)||!c.background||!Object.hasOwn(c,'qr_zone'))throw Error();
   // Mỗi cặp sản phẩm/thành phần có số vùng ảnh và khổ riêng; SP7 còn bắt buộc vùng QR khóa.
   const slots={'1:1':3,'2:1':4,'3:1':4,'4:1':1,'5:1':1,'6:1':3,'7:1':3,'8:1':3,'8:2':1};
   const sizes={'1:1':'5x15','2:1':'5x15','3:1':'10x15','4:1':'10x15','5:1':'A5',
    '6:1':'A5','7:1':'5x15','8:1':'5x15','8:2':'10x15'};
   for(const p of products){const key=`${p.product_id}:${p.component_no}`;
    if(slots[key]===undefined||c.source_images.length!==slots[key]||physicalSize!==sizes[key])throw Error();
    if(p.product_id===7&&(!c.qr_zone?.enabled||!c.qr_zone?.locked))throw Error();
    require('../designs/persistence.validator').validateCanvasConfig(c,p.product_id);}
   configJson=JSON.stringify(c);
  }catch{fail('ASSET_CONFIG_INVALID','Cấu hình mẫu không hợp lệ với quy cách Studio.');}
 }
 // Buộc gửi mốc đã đọc khi sửa để server phát hiện dữ liệu đã bị người khác cập nhật.
 let expectedUpdatedAt=null;
 if(resourceId){expectedUpdatedAt=body.expected_updated_at;
  if(!expectedUpdatedAt||Number.isNaN(new Date(expectedUpdatedAt).getTime()))fail('ASSET_VERSION_REQUIRED','Cần mốc cập nhật để tránh ghi đè.');}
 return {kind,id:resourceId,type,code,name,fileId,sourceUrl,licenseSource,licenseStatus,isActive,requestId,
  products,physicalSize,configJson,templateVersion,expectedUpdatedAt};
}
module.exports={list,id,write};
