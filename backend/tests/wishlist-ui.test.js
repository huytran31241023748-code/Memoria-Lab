const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const moduleUrl=pathToFileURL(resolve(__dirname,'../../js/wishlist/store.js')).href;

test('lưu và bỏ yêu thích chỉ thay đổi giao diện sau API thành công',async t=>{
  const {createWishlistStore}=await import(moduleUrl);
  const dom=new JSDOM('',{url:'https://memoria.test/products.html'});t.after(()=>dom.window.close());
  const calls=[];let fail=false;
  const request=async(path,options)=>{calls.push([path,options?.method]);if(path==='auth/me')return {success:true,data:{id:1,role:'customer'}};if(path==='wishlist')return {success:true,data:{product_ids:[]}};if(fail)throw new Error('offline');return {success:true,data:{}};};
  const store=createWishlistStore(dom.window,{request});await store.load();
  await store.toggle(7);assert.equal(store.has(7),true);
  fail=true;await assert.rejects(store.toggle(7));assert.equal(store.has(7),true);
  assert.deepEqual(calls.filter(x=>x[0]==='wishlist/7').map(x=>x[1]),['PUT','DELETE']);
});

test('khách chưa đăng nhập lưu yêu cầu, đăng nhập xong tự lưu sản phẩm',async t=>{
  const {createWishlistStore}=await import(moduleUrl);
  const dom=new JSDOM('',{url:'https://memoria.test/products.html'});t.after(()=>dom.window.close());
  let role='guest', redirect='';
  const request=async(path,options)=>{if(path==='auth/me'){if(role==='guest')throw Object.assign(new Error(),{status:401});return {success:true,data:{id:2,role:'customer'}};}if(path==='wishlist')return {success:true,data:{product_ids:[]}};return {success:true,data:{product_id:7,saved:true}};};
  const store=createWishlistStore(dom.window,{request,redirect:url=>{redirect=url;}});await store.load();
  await store.toggle(7);assert.match(redirect,/login\.html/);
  role='customer';await store.load();assert.equal(store.has(7),true);
});

test('sau đăng nhập không báo đã lưu khi API trả phản hồi không hợp lệ',async t=>{
  const {createWishlistStore}=await import(moduleUrl);
  const dom=new JSDOM('',{url:'https://memoria.test/products.html'});t.after(()=>dom.window.close());
  dom.window.sessionStorage.setItem('memoria_wishlist_pending',JSON.stringify({id:7,at:Date.now()}));
  const request=async path=>path==='auth/me'?{success:true,data:{id:2,role:'customer'}}:path==='wishlist'?{success:true,data:{product_ids:[]}}:{success:false};
  const store=createWishlistStore(dom.window,{request});
  await assert.rejects(store.load());
  assert.equal(store.has(7),false);
  assert.equal(store.state(),'error');
  assert.ok(dom.window.sessionStorage.getItem('memoria_wishlist_pending'));
});

test('hỏi trước khi bỏ sản phẩm khỏi Wishlist; chỉ đồng ý mới xác nhận xóa',async t=>{
  const url=pathToFileURL(resolve(__dirname,'../../js/wishlist/confirm.js')).href;
  const {confirmRemoval}=await import(url);
  const dom=new JSDOM('<main></main>',{url:'https://memoria.test/account.html'});t.after(()=>dom.window.close());
  const proto=dom.window.HTMLDialogElement.prototype;
  proto.showModal=function(){this.open=true;};proto.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
  let answer=confirmRemoval(dom.window.document,'Thiệp');
  dom.window.document.querySelector('[data-confirm-cancel]').click();assert.equal(await answer,false);
  answer=confirmRemoval(dom.window.document,'Thiệp');
  dom.window.document.querySelector('[data-confirm-remove]').click();assert.equal(await answer,true);
});
