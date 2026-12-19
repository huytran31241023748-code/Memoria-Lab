// Lọc tài nguyên được công bố và dựng URL media; giữ đường tra sticker cũ cho thiết kế đã lưu.
const model=require('../../models/assets/asset.model');
const validator=require('../../validators/assets/management.validator');
const {AppError}=require('../../utils/app-error');
async function listAssets({query}) {
 const input=validator.list(query);
 const result=await model.list({...input,status:'active',publicOnly:true});
 return {...result,items:result.items.map(({id,code,name,type,public_path,file_id,template_version,physical_size,product_labels})=>
  ({id,code,name,type,...(type==='font' && file_id ? {font_file_id:file_id} : {}),media_url:file_id?`/api/assets/${type==='template'?'template':'asset'}/${id}/media`:
   /^assets\/studio\/[\w./-]+$/.test(public_path||'')?`/${public_path}`:null,
   template_version,physical_size,product_labels})),
  summary:{total:result.total}};
}
// Tài nguyên ngừng cung cấp chỉ được tra lại khi còn tham chiếu lịch sử và license đã xác nhận.
async function resolveSticker({params}){
 if(!/^[A-Za-z0-9_-]{2,64}$/.test(params.code||''))throw new AppError(400,'ASSET_CODE_INVALID','Mã tài nguyên không hợp lệ.');
 const item=await model.findHistoricalSticker(params.code);
 if(!item)throw new AppError(404,'ASSET_NOT_FOUND','Không tìm thấy tài nguyên.');
 return {id:item.id,code:item.code,name:item.name,type:item.type,
  media_url:item.file_id?`/api/assets/asset/${item.id}/media`:
   /^assets\/studio\/[\w./-]+$/.test(item.public_path||'')?`/${item.public_path}`:null};
}
module.exports = { listAssets,resolveSticker };
