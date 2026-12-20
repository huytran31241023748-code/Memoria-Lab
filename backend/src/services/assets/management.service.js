// Kiểm tra định danh, file, license và xung đột phiên bản trước khi ghi tài nguyên Studio.
const {AppError}=require('../../utils/app-error');
const validator=require('../../validators/assets/management.validator');
const model=require('../../models/assets/asset.model');
const db=require('../../models/payments/db-session.model');

async function listAssets({query}) {return model.list({...validator.list(query),publicOnly:false});}
async function getAsset({params}) {
 const {kind,id}=validator.id(params),resource=await model.detail(kind,id);
 if(!resource)throw new AppError(404,'ASSET_NOT_FOUND','Không tìm thấy tài nguyên.');
 return resource;
}
// Thêm hoặc sửa metadata tài nguyên đều đi qua kiểm tra phiên bản và hồ sơ nguồn. Chỉ kiểm tra file tải lên khi đầu vào có tham chiếu phù hợp.
async function saveAsset({params={},body,user}){
 const input=validator.write(body,params);
 const old=input.id?await model.detail(input.kind,input.id):null;
 if(input.id&&!old)throw new AppError(404,'ASSET_NOT_FOUND','Không tìm thấy tài nguyên.');
 if(old&&(old.code!==input.code||old.type!==input.type))throw new AppError(409,'ASSET_IDENTITY_IMMUTABLE','Không thể đổi mã hoặc loại tài nguyên.');
 if(!input.fileId&&!old?.file_id&&!old?.public_path&&!old?.preview_path)
  throw new AppError(400,'ASSET_FILE_REQUIRED','Cần file đã tải lên trước khi lưu.');
 // File mới phải thuộc Admin hiện tại, đúng purpose, sẵn sàng và khớp loại ảnh/font của tài nguyên.
 if(input.fileId&&input.fileId!==old?.file_id&&input.fileId!==old?.preview_file_id){
  const q=await db.createRequest();q.input('id',db.sql.Int,input.fileId).input('user',db.sql.Int,user.id);
  const {recordset}=await q.query(`SELECT file_id,mime_type FROM dbo.files WHERE file_id=@id AND user_id=@user
    AND purpose='studio_asset' AND status='ready' AND deleted_at IS NULL;`);
  if(!recordset.length)throw new AppError(409,'ASSET_FILE_INVALID','File chưa sẵn sàng hoặc không thuộc phiên Admin.');
  if(recordset.length){const mime=recordset[0].mime_type;
   if(input.type==='font'? !['font/ttf','font/otf'].includes(mime):!['image/png','image/jpeg','image/webp'].includes(mime))
    throw new AppError(409,'ASSET_FILE_TYPE_INVALID','File không phù hợp với loại tài nguyên.');}
 }
 if(input.isActive&&old?.license_status!=='confirmed'&&input.licenseStatus!=='confirmed')
  throw new AppError(409,'ASSET_LICENSE_INCOMPLETE','License chưa được xác nhận.');
 try{
  const result=await model.write(input);
  if(result.missing)throw new AppError(404,'ASSET_NOT_FOUND','Không tìm thấy tài nguyên.');
  if(result.conflict)throw new AppError(409,'ASSET_VERSION_CONFLICT','Tài nguyên đã được người khác cập nhật.');
  if(result.mappingInvalid)throw new AppError(400,'ASSET_MAPPING_INVALID','Sản phẩm hoặc thành phần không tồn tại.');
  if(result.fileRequired)throw new AppError(400,'ASSET_FILE_REQUIRED','Cần tải preview mới khi thay đổi cấu hình hoặc mapping mẫu.');
  if(result.fileInHistory)throw new AppError(409,'ASSET_FILE_IN_HISTORY','Tài nguyên đã được dùng trong thiết kế đã lưu. Hãy tạo tài nguyên mới để dùng file khác.');
  return result;
 }catch(error){
  if([2601,2627].includes(error.number))throw new AppError(409,'ASSET_CODE_DUPLICATE','Mã tài nguyên hoặc phiên bản đã tồn tại.');
  throw error;
 }
}
// Tách thay đổi trạng thái khỏi sửa metadata để mỗi thao tác ghi giữ đúng hạn chế của tài nguyên đang được dùng.
async function setStatus({params,body}){
 const {kind,id}=validator.id(params);
 if(!body||typeof body.is_active!=='boolean'||Object.keys(body).length!==1)
  throw new AppError(400,'ASSET_STATUS_INVALID','Trạng thái không hợp lệ.');
 const resource=await model.detail(kind,id);
 if(!resource)throw new AppError(404,'ASSET_NOT_FOUND','Không tìm thấy tài nguyên.');
 if(body.is_active&&resource.license_status!=='confirmed')
  throw new AppError(409,'ASSET_LICENSE_INCOMPLETE','License chưa được xác nhận.');
 return model.setActive(kind,id,body.is_active);
}
module.exports={listAssets,getAsset,saveAsset,setStatus};
