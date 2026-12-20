const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const moduleUrl=pathToFileURL(resolve(__dirname,'../../js/wishlist/store.js')).href;

// Chỉ đổi trạng thái trái tim khi máy chủ xác nhận thao tác.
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

// Kiểm tra khách chưa đăng nhập có thể thay đổi danh sách trên trình duyệt.
test('khách thêm và bỏ yêu thích, giữ danh sách khi tải lại mà không đăng nhập', async t => {
  const {createWishlistStore}=await import(moduleUrl);
  const dom=new JSDOM('',{url:'https://memoria.test/products.html'});t.after(()=>dom.window.close());
  const request = async path => {
    assert.equal(path, 'auth/me');
    throw Object.assign(new Error('Chưa đăng nhập'), {status: 401});
  };
  const store = createWishlistStore(dom.window, {request});
  await store.load();
  await store.toggle(7);
  assert.equal(store.has(7), true);
  assert.equal(dom.window.location.pathname, '/products.html');

  const restored = createWishlistStore(dom.window, {request});
  await restored.load();
  assert.deepEqual(restored.ids(), [7]);
  await restored.toggle(7);
  await store.load();
  assert.deepEqual(store.ids(), []);
});

// Thử chuyển phiên để bảo đảm danh sách khách và danh sách tài khoản được tách riêng.
test('Wishlist khách và tài khoản dùng dữ liệu riêng khi đổi phiên', async t => {
  const {createWishlistStore}=await import(moduleUrl);
  const dom=new JSDOM('',{url:'https://memoria.test/products.html'});t.after(()=>dom.window.close());
  let signedIn = false;
  const request = async path => {
    if (path === 'auth/me') {
      if (!signedIn) throw Object.assign(new Error('Chưa đăng nhập'), {status: 401});
      return {success: true, data: {id: 2, role: 'customer'}};
    }
    assert.equal(path, 'wishlist');
    return {success: true, data: {product_ids: [8]}};
  };
  const store = createWishlistStore(dom.window, {request});
  await store.load();
  await store.toggle(7);
  signedIn = true;
  await store.load();
  assert.deepEqual(store.ids(), [8]);
  signedIn = false;
  await store.load();
  assert.deepEqual(store.ids(), [7]);
});

// Kiểm tra lựa chọn của khách trước khi bỏ sản phẩm yêu thích.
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
