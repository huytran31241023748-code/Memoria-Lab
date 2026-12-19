// Nhận file tài nguyên, kiểm tra nội dung thực rồi lưu metadata; tách quyền xem Admin và danh mục Studio.
const {randomUUID}=require('node:crypto');
const {fileTypeFromBuffer}=require('file-type');
const {imageSize}=require('image-size');
const {AppError}=require('../../utils/app-error');
const database=require('../../config/database');
const {sql}=database;
const storage=require('../../services/uploads/r2-storage.service');
const model=require('../../models/assets/asset.model');
const {id:parseId}=require('../../validators/assets/management.validator');

const maxBytes=10_000_000;
// Đối chiếu chữ ký file, MIME thực và kích thước; không tin phần mở rộng hoặc Content-Type từ trình duyệt.
async function identify(buffer,mime){
 if(!Buffer.isBuffer(buffer)||buffer.length<12||buffer.length>maxBytes)throw new AppError(413,'ASSET_FILE_INVALID','Kích thước file không hợp lệ.');
 const png=buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 const webp=buffer.toString('ascii',0,4)==='RIFF'&&buffer.toString('ascii',8,12)==='WEBP';
 const jpg=buffer[0]===255&&buffer[1]===216&&buffer[2]===255;
 const ttf=buffer.readUInt32BE(0)===0x00010000;
 const otf=buffer.toString('ascii',0,4)==='OTTO';
 const expected=png?['image/png','png']:webp?['image/webp','webp']:jpg?['image/jpeg','jpg']:
  ttf?['font/ttf','ttf']:otf?['font/otf','otf']:null;
 if(!expected||mime!==expected[0])throw new AppError(415,'ASSET_FILE_TYPE_INVALID','Định dạng file không được hỗ trợ.');
 const detected=await fileTypeFromBuffer(buffer);
 if(!detected||detected.mime!==expected[0])throw new AppError(415,'ASSET_FILE_TYPE_INVALID','Nội dung file không khớp định dạng khai báo.');
 if(expected[1]==='ttf'||expected[1]==='otf'){
  if(buffer.length<16||buffer.readUInt16BE(4)<1||buffer.readUInt16BE(4)>4096)
   throw new AppError(415,'ASSET_FILE_TYPE_INVALID','Font không có bảng dữ liệu hợp lệ.');
  return {mime:expected[0],extension:expected[1],width:null,height:null};
 }else{
  let size;try{size=imageSize(buffer);}catch{throw new AppError(415,'ASSET_FILE_TYPE_INVALID','Ảnh không đọc được kích thước.');}
  if(!Number.isSafeInteger(size.width)||size.width<1||!Number.isSafeInteger(size.height)||size.height<1)
   throw new AppError(415,'ASSET_FILE_TYPE_INVALID','Ảnh không có kích thước hợp lệ.');
  return {mime:expected[0],extension:expected[1],width:size.width,height:size.height};
 }
}
async function upload(req,res){
 const type=await identify(req.body,req.headers['content-type']);
 const key=`studio/assets/${randomUUID()}.${type.extension}`;
 await storage.putObject({storageKey:key,contentType:type.mime,buffer:req.body});
 try{
  const pool=await database.getPool(),q=pool.request();
  q.input('user',sql.Int,req.user.id).input('key',sql.NVarChar(512),key)
   .input('mime',sql.VarChar(100),type.mime).input('size',sql.BigInt,req.body.length)
   .input('width',sql.Int,type.width).input('height',sql.Int,type.height);
  const {recordset}=await q.query(`INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
    OUTPUT INSERTED.file_id VALUES(@user,'studio_asset',@key,@mime,@size,@width,@height,'ready');`);
  res.status(201).json({success:true,data:{file_id:recordset[0].file_id,mime_type:type.mime,size_bytes:req.body.length}});
 // Nếu không lưu được metadata, dọn object vừa upload để tránh file mồ côi.
 }catch(error){await storage.deleteObject({storageKey:key}).catch(()=>{});throw error;}
}
async function media(req,res){
 const {kind,id}=parseId(req.params),item=await model.detail(kind,id);
 if(!item||(!req.isAdminAssetMedia&&((!item.is_active&&!item.in_history)||item.license_status!=='confirmed')))
  throw new AppError(404,'ASSET_NOT_FOUND','Không tìm thấy tài nguyên.');
 const fileId=kind==='template'?item.preview_file_id:item.file_id;
 // Font lịch sử phải trỏ đúng file của tài nguyên đang tra, không cho mượn URL để đọc file khác.
 const requestedFont=req.query?.font_file_id;
 if(requestedFont!==undefined && (kind!=='asset'||item.type!=='font'||requestedFont!==String(fileId)))
  throw new AppError(404,'ASSET_FILE_NOT_FOUND','Không tìm thấy phiên bản phông chữ.');
 if(!fileId)throw new AppError(404,'ASSET_FILE_NOT_FOUND','Tài nguyên này dùng file tĩnh.');
 const pool=await database.getPool(),q=pool.request();q.input('id',sql.Int,fileId);
 const {recordset}=await q.query(`SELECT storage_key,mime_type FROM dbo.files WHERE file_id=@id
   AND purpose='studio_asset' AND status='ready' AND deleted_at IS NULL;`);
 if(!recordset.length || (requestedFont!==undefined && !['font/ttf','font/otf'].includes(recordset[0].mime_type)))throw new AppError(404,'ASSET_FILE_NOT_FOUND','Không tìm thấy file tài nguyên.');
 const file=recordset[0],result=await storage.readObjectStream({storageKey:file.storage_key,maxBytes});
 res.set('Content-Type',file.mime_type);res.set('Content-Length',String(result.contentLength));
 res.set('Cache-Control','private, max-age=60');
 result.body.pipe(res);
}
module.exports={upload,media,maxBytes,identify};
