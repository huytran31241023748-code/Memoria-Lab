import {registerStudioCatalogSticker,getStudioSticker} from './sticker-catalog.js';

function mediaUrl(item){
  if(typeof item.media_url==='string'&&(/^\/api\/assets\/(template|asset)\/\d+\/media$/.test(item.media_url)||
    /^\/assets\/studio\/[\w./-]+$/.test(item.media_url)))return item.media_url;
  if(item.file_id)return `/api/assets/${item.type==='template'?'template':'asset'}/${item.id}/media`;
  return typeof item.public_path==='string'&&/^assets\/studio\/[\w./-]+$/.test(item.public_path)?`/${item.public_path}`:null;
}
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
    backgrounds:items.filter(x=>x.type==='background'&&mediaUrl(x))};
}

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
