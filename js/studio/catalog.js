import { isStudioMediaUrl } from './media-url.js';
import {registerStudioCatalogSticker,getStudioSticker} from './sticker-catalog.js';

// Ưu tiên URL media đã được kiểm tra; nếu thiếu thì tạo URL theo loại tài nguyên.
function mediaUrl(item){
  if (isStudioMediaUrl(item.media_url)) return item.media_url;
  const candidate = item.file_id
    ? '/api/assets/' + (item.type === 'template' ? 'template' : 'asset') + '/' + item.id + '/media'
    : '/' + item.public_path;
  return isStudioMediaUrl(candidate) ? candidate : null;
}
// Tải phân trang danh mục rồi tách sticker, phông chữ và nền dùng được trong Studio.
export async function loadStudioCatalog(fetcher=fetch){
  const items=[];
  for(let page=1;page<=10;page++){
    const response=await fetcher(`/api/assets?page=${page}&page_size=50`,{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)throw Error('Không thể tải danh mục tài nguyên Studio.');
    const payload=await response.json();if(!payload?.success||!Array.isArray(payload.data?.items))throw Error('Danh mục tài nguyên không hợp lệ.');
    items.push(...payload.data.items);
    if(items.length>=payload.data.total)break;
  }
  const stickers=[];
  for(const item of items.filter(x=>x.type==='sticker')){
    const builtIn=item.code.startsWith('stk_')?getStudioSticker(item.code.slice(4).replaceAll('_','-')):null;
    const url=mediaUrl(item);
    if(builtIn)stickers.push(builtIn);
    else if(url){const registered=registerStudioCatalogSticker({id:item.code,label:item.name,url});if(registered)stickers.push(registered);}
  }
  return {items,stickers,fonts:items.filter(x=>x.type==='font'&&mediaUrl(x)).map(x=>({...x,url:mediaUrl(x)})),
    backgrounds:items.filter(x=>x.type==='background'&&mediaUrl(x)).map(x=>({...x,url:mediaUrl(x)}))};
}

// Nạp lại các sticker được tham chiếu trong thiết kế cũ nhưng chưa có trong danh mục hiện tại.
export async function registerHistoricalStickers(config,fetcher=fetch){
  const markers=new Set((config?.text_layers||[]).map(layer=>/^\[\[sticker:([A-Za-z0-9_-]{2,64})\]\]$/.exec(layer.content||'')?.[1]).filter(Boolean));
  for(const code of markers){
    if(getStudioSticker(code))continue;
    const response=await fetcher(`/api/assets/sticker/${encodeURIComponent(code)}`,{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)throw Error(`Không thể nạp sticker lịch sử ${code}.`);
    const payload=await response.json(),item=payload?.data,url=item&&mediaUrl(item);
    if(!url||!registerStudioCatalogSticker({id:code,label:item.name,url}))throw Error(`Sticker lịch sử ${code} không hợp lệ.`);
  }
}
