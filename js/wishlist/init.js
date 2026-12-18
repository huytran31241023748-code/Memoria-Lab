import {createWishlistStore} from './store.js';
import {confirmRemoval} from './confirm.js';
const view=window, document=view.document;
const store=createWishlistStore(view);
let busy=new Set();
const notice=document.createElement('div');
notice.className='wishlist-notice';notice.setAttribute('role','status');notice.hidden=true;
const noticeText=document.createElement('span');
const dismiss=document.createElement('button');
dismiss.type='button';dismiss.className='wishlist-notice__close';dismiss.setAttribute('aria-label','Đóng thông báo');dismiss.textContent='×';
notice.append(noticeText,dismiss);
document.body.append(notice);
// Dùng cùng vùng thông báo cho kết quả thao tác và lỗi tải danh sách.
const say=message=>{noticeText.textContent=message;notice.hidden=!message;};
dismiss.addEventListener('click',()=>say(''));

// Gắn nút yêu thích vào thẻ sản phẩm hoặc khu vực chi tiết.
function attach(container,id,name,detail=false) {
  if (!Number.isSafeInteger(id)||id<1||container.querySelector(':scope > [data-wishlist-button]'))return;
  const button=document.createElement('button');button.type='button';button.className=detail?'wishlist-heart wishlist-heart--detail':'wishlist-heart';button.dataset.wishlistButton=String(id);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M20.8 4.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z');svg.append(path);button.append(svg);
  const label=detail?document.createElement('span'):null;
  if(label)button.append(label);
  // Đồng bộ trạng thái trái tim với dữ liệu đã lưu của sản phẩm.
  const render=()=>{
    const active=store.has(id),state=store.state();
    const title=detail?document.querySelector('#product-title')?.textContent||name:name;
    button.setAttribute('aria-pressed',String(active));
    button.setAttribute('aria-label',`${active?'Bỏ':'Thêm'} ${title||'sản phẩm'} ${active?'khỏi':'vào'} yêu thích`);
    if(label&&label.textContent!==(active?'Đã lưu':'Lưu'))label.textContent=active?'Đã lưu':'Lưu';
    button.disabled=busy.has(id)||['loading','idle','forbidden'].includes(state);
  };
  button.updateWishlistState=render;render();
  // Hỏi lại khi bỏ sản phẩm ngay trên trang danh sách yêu thích.
  button.addEventListener('click',async event=>{
    event.preventDefault();event.stopPropagation();
    if (busy.has(id))return;
    if (store.has(id)&&container.closest('#wishlist')) {
      if (!await confirmRemoval(document,name)) return;
      if (store.state()!=='ready'||!store.has(id)) {say('Phiên hoặc danh sách đã thay đổi. Vui lòng thử lại.');return;}
    }
    busy.add(id);render();say('');
    try{await store.toggle(id);}catch{say('Không cập nhật được yêu thích. Vui lòng thử lại.');}
    finally{busy.delete(id);render();}
  });
  container.append(button);
}
// Tìm các vùng sản phẩm mới được dựng để bổ sung nút yêu thích.
function scan(){
  for(const card of document.querySelectorAll('.product-card[data-product-id]')){
    const image=card.querySelector('.product-card__img-box');
    if(image)attach(card,Number(card.dataset.productId),card.querySelector('.product-card__title')?.textContent);
  }
  const detail=document.querySelector('[data-wishlist-mount]');
  if(detail){
    attach(detail,Number(new URLSearchParams(view.location.search).get('id')),document.querySelector('#product-title')?.textContent,true);
    detail.querySelector('[data-wishlist-button]')?.updateWishlistState?.();
  }
}
const observer=new MutationObserver(scan);observer.observe(document.body,{childList:true,subtree:true});scan();
store.subscribe(()=>{
  document.querySelectorAll('[data-wishlist-button]').forEach(button=>button.updateWishlistState?.());
  if(store.state()==='error')say('Chưa tải được danh sách yêu thích. Vui lòng tải lại trang.');
  else if(store.state()==='ready'||store.state()==='guest')say('');
  document.dispatchEvent(new CustomEvent('memoria:wishlist-change'));
});
// Tải lại trạng thái khi phiên thay đổi hoặc khi khách quay lại trang.
document.addEventListener('memoria:auth-changed',()=>store.load().catch(()=>{}));
document.addEventListener('memoria:session-changed',()=>store.load().catch(()=>{}));
view.addEventListener('pageshow',event=>{if(event.persisted)store.load().catch(()=>{});});
store.load().catch(()=>{});

const panel=document.querySelector('#wishlist');
if(panel){
  const filters=panel.querySelector('[data-wishlist-filters]'),list=panel.querySelector('[data-wishlist-list]');
  const status=panel.querySelector('[data-wishlist-status]'),retry=panel.querySelector('[data-wishlist-retry]');
  let catalog=null,loading=false,sequence=0;
  const values=name=>filters.elements.namedItem(name).value;
  // Lấy danh mục để ghép mã đã lưu với thông tin sản phẩm.
  async function loadCatalog(){
    const token=++sequence;loading=true;render();
    try{const result=await view.MemoriaProductApi.list({});if(token!==sequence)return;catalog=Array.isArray(result)?result:[];}
    catch{if(token!==sequence)return;catalog=null;}
    loading=false;render();
  }
  // Áp dụng các bộ lọc rồi dựng thẻ từ những sản phẩm còn phù hợp.
  function render(){
    if(view.location.hash!=='#wishlist')return;
    list.replaceChildren();retry.hidden=true;
    if(store.state()==='loading'||store.state()==='idle'||loading){status.textContent='Đang tải danh sách yêu thích…';return;}
    if(store.state()!=='ready'||!catalog){status.textContent='Chưa tải được danh sách yêu thích. Vui lòng thử lại.';retry.hidden=false;return;}
    const ids=new Set(store.ids());
    const q=values('search').trim().toLocaleLowerCase('vi');
    const category=values('category'),material=values('material'),size=values('size'),theme=values('theme'),price=values('price');
    const filtered=catalog.filter(p=>{
      const attrs=p.filterAttributes||{}, amount=Number(p.price);
      return ids.has(Number(p.id))&&(!q||String(p.name).toLocaleLowerCase('vi').includes(q))&&(!category||p.category===category)&&
        (!material||attrs.materials?.includes(material))&&(!size||attrs.sizes?.includes(size))&&(!theme||attrs.styles?.includes(theme))&&
        (!price||(price==='under-100'&&amount<100000)||(price==='100-150'&&amount>=100000&&amount<150000)||(price==='150-200'&&amount>=150000&&amount<200000)||(price==='over-200'&&amount>=200000));
    });
    if(values('sort')==='price_asc')filtered.sort((a,b)=>a.price-b.price);
    if(values('sort')==='price_desc')filtered.sort((a,b)=>b.price-a.price);
    if(!filtered.length){status.textContent=ids.size?'Không có sản phẩm phù hợp với bộ lọc.':'Bạn chưa lưu sản phẩm yêu thích nào.';return;}
    status.textContent=`${filtered.length} sản phẩm`;
    if(typeof view.createProductCard!=='function'){status.textContent='Không tải được thẻ sản phẩm.';return;}
    view.products.splice(0,view.products.length,...catalog);
    list.replaceChildren(...filtered.map(product=>view.createProductCard(product)));
  }
  // Cập nhật kết quả tại chỗ khi thay đổi hoặc đặt lại bộ lọc.
  filters.addEventListener('submit',event=>event.preventDefault());
  filters.addEventListener('input',render);filters.addEventListener('change',render);
  filters.addEventListener('reset',()=>view.setTimeout(render,0));
  retry.addEventListener('click',()=>{store.load().catch(()=>{});loadCatalog();});
  store.subscribe(render);
  view.addEventListener('hashchange',()=>{if(view.location.hash==='#wishlist'){if(!catalog)loadCatalog();else render();}});
  if(view.location.hash==='#wishlist')loadCatalog();
}
