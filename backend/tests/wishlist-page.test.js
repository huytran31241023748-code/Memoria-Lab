const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');

test('trang Wishlist dùng thẻ sản phẩm, lọc và chỉ xóa sau xác nhận',async t=>{
  // Dựng danh sách yêu thích và hộp xác nhận trong trình duyệt giả lập.
  const dom=new JSDOM(`<section id="wishlist"><form data-wishlist-filters><input name="search"><select name="category"><option value="">Tất cả</option><option value="cards">Thiệp</option></select><select name="material"><option value=""></option></select><select name="size"><option value=""></option></select><select name="theme"><option value=""></option></select><select name="price"><option value=""></option></select><select name="sort"><option value=""></option></select></form><p data-wishlist-status></p><button data-wishlist-retry></button><div data-wishlist-list></div></section>`,{url:'https://memoria.test/account.html#wishlist'});
  const original={window:global.window,document:global.document,MutationObserver:global.MutationObserver,CustomEvent:global.CustomEvent,fetch:global.fetch};
  Object.assign(global,{window:dom.window,document:dom.window.document,MutationObserver:dom.window.MutationObserver,CustomEvent:dom.window.CustomEvent});
  t.after(()=>{Object.assign(global,original);dom.window.close();});
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
  // Mô phỏng danh mục và danh sách mã đã lưu bằng hai nguồn dữ liệu riêng.
  const products=[{id:7,name:'Thiệp',price:90000,category:'cards',filterAttributes:{}},{id:8,name:'Ảnh',price:100000,category:'photostrip',filterAttributes:{}}];
  dom.window.products=[];dom.window.MemoriaProductApi={list:async()=>products};
  dom.window.createProductCard=p=>{const card=dom.window.document.createElement('article');card.className='product-card';card.dataset.productId=p.id;card.innerHTML='<a class="product-card__img-box"></a><h3 class="product-card__title"></h3>';card.querySelector('h3').textContent=p.name;return card;};
  let ids=[7,8];const json=data=>Response.json({success:true,data});
  global.fetch=async(path,opts={})=>{if(path==='/api/auth/me')return json({id:1,role:'customer'});if(path==='/api/wishlist')return json({product_ids:ids});if(path==='/api/wishlist/7'&&opts.method==='DELETE'){ids=ids.filter(id=>id!==7);return json({saved:false});}throw Error(path);};
  await import(pathToFileURL(resolve(__dirname,'../../js/wishlist/init.js')).href+'?test=wishlist-page');
  await new Promise(r=>setTimeout(r,40));
  assert.equal(dom.window.document.querySelectorAll('[data-wishlist-button]').length,2);
  // Lọc theo danh mục rồi xác nhận bỏ một sản phẩm khỏi danh sách.
  const category=dom.window.document.querySelector('[name=category]');category.value='cards';category.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
  await new Promise(r=>setTimeout(r,30));
  assert.equal(dom.window.document.querySelectorAll('[data-wishlist-button]').length,1,dom.window.document.body.innerHTML);
  dom.window.document.querySelector('[data-wishlist-button]').click();
  dom.window.document.querySelector('[data-confirm-cancel]').click();await new Promise(r=>setImmediate(r));assert.deepEqual(ids,[7,8]);
  dom.window.document.querySelector('[data-wishlist-button]').click();dom.window.document.querySelector('[data-confirm-remove]').click();await new Promise(r=>setTimeout(r,30));
  assert.deepEqual(ids,[8]);assert.match(dom.window.document.querySelector('[data-wishlist-status]').textContent,/Không có sản phẩm/);
  // Cho API trả lỗi để thử đóng thông báo và tải lại sau khi phiên thay đổi.
  global.fetch=async path=>{
    if(path==='/api/auth/me')return json({id:1,role:'customer'});
    if(path==='/api/wishlist')return Response.json({error:{message:'Lỗi'}},{status:503});
    throw Error(path);
  };
  dom.window.document.dispatchEvent(new dom.window.CustomEvent('memoria:session-changed'));
  await new Promise(r=>setTimeout(r,30));
  const notice=dom.window.document.querySelector('.wishlist-notice');
  assert.equal(notice.hidden,false);
  assert.match(notice.textContent,/Chưa tải được danh sách yêu thích/);
  notice.querySelector('[aria-label="Đóng thông báo"]').click();
  assert.equal(notice.hidden,true);
  global.fetch=async path=>path==='/api/auth/me'?json({id:1,role:'customer'}):json({product_ids:[8]});
  dom.window.document.dispatchEvent(new dom.window.CustomEvent('memoria:session-changed'));
  await new Promise(r=>setTimeout(r,30));
  assert.equal(notice.hidden,true);
});
