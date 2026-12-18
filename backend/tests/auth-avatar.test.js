const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const tick = () => new Promise(resolve => setImmediate(resolve));

// Mô phỏng xóa ảnh thất bại rồi thử lại ngay trong hộp xác nhận.
test('Xóa avatar cần xác nhận, lỗi cho thử lại, thành công cập nhật header', async t => {
  let calls = 0, changes = 0;
  const { document, account, dialog } = await setup(t, async (url, options) => {
    assert.equal(url, '/api/auth/avatar');
    if (options.method !== 'DELETE') return Response.json({success:true,data:{url:'https://example.test/photo'}});
    if (++calls === 1) return Response.json({}, {status:500});
    return Response.json({success:true,data:{file_id:null,avatarChanged:true}});
  });
  document.addEventListener('memoria:avatar-changed', () => changes++);
  account(2);
  await tick();
  const remove = dialog.querySelector('[data-avatar-remove]');
  document.querySelector('[data-avatar-open]').click();
  assert.equal(remove.hidden, false);
  remove.click();
  assert.equal(calls, 0);
  remove.click();
  await tick();
  assert.equal(dialog.open, true);
  assert.equal(changes, 0);
  remove.click();
  remove.click();
  await tick();
  assert.equal(calls, 2);
  assert.equal(changes, 1);
  assert.equal(dialog.open, false);
  assert.equal(remove.hidden, true);
  assert.equal(document.querySelector('[data-avatar-image]').hidden, true);
});

// Kiểm tra chủ ảnh bằng phiên để tránh xóa ảnh theo mã tài khoản do trình duyệt tự gửi.
test('Xóa avatar chỉ lấy chủ tài khoản từ phiên', async t => {
  const model = require('../src/models/auth/avatar.model');
  const service = require('../src/services/auth/avatar.service');
  const call = t.mock.method(model, 'removeAvatar', async id => id === 2);
  await service.removeAvatar({user:{id:2},body:{user_id:3}});
  assert.deepEqual(call.mock.calls[0].arguments, [2]);
  await assert.rejects(service.removeAvatar({user:{id:4}}), {code:'AUTH_REQUIRED'});
});

// Chuẩn bị trang tài khoản và thay thế thao tác mạng cho từng ca kiểm thử.
async function setup(t, handler) {
  const dom = new JSDOM(fs.readFileSync(path.join(__dirname,'../../account.html'),'utf8'),{url:'http://localhost:3001/account.html'});
  const {document}=dom.window;
  const dialog=document.querySelector('[data-avatar-dialog]');
  dialog.showModal=()=>dialog.setAttribute('open','');
  dialog.close=()=>{dialog.removeAttribute('open');dialog.dispatchEvent(new dom.window.Event('close'));};
  dom.window.URL.createObjectURL=()=> 'blob:avatar-test';
  dom.window.URL.revokeObjectURL=()=> {};
  t.mock.method(globalThis,'fetch',handler);
  const {mountAccountAvatar}=await import(pathToFileURL(path.join(__dirname,'../../js/account/avatar.js')).href);
  mountAccountAvatar(document);
  const account=id=>document.dispatchEvent(new dom.window.CustomEvent('memoria:account-profile',{detail:id?{id}:null}));
  const choose=file=>{
    const event=new dom.window.Event('drop',{bubbles:true,cancelable:true});
    Object.defineProperty(event,'dataTransfer',{value:{files:[file]}});
    document.querySelector('[data-avatar-drop]').dispatchEvent(event);
  };
  t.after(()=>dom.window.close());
  return {dom,document,dialog,account,choose};
}

// Dùng cùng quy tắc kiểm tra ảnh cho thao tác chọn tệp và kéo thả.
test('avatar: file picker/drag drop kiểm tra ảnh và chỉ lưu sau upload + complete',async t=>{
  const calls=[];
  let linked=false;
  const context=await setup(t,async(url,options={})=>{
    calls.push({url,options});
    if(url==='/api/auth/avatar')return Response.json({success:true,data:{url:linked?'https://private.example.test/image':null}});
    if(url==='/api/auth/avatar/uploads')return Response.json({success:true,data:{file_id:23,upload_url:'https://private.example.test/put',upload_method:'PUT',upload_headers:{'Content-Type':'image/png'}}});
    if(url==='/api/auth/avatar/uploads/23/complete'){linked=true;return Response.json({success:true,data:{avatarChanged:true}});}
    throw new Error('Unexpected request');
  });
  const {document,dom,account,choose,dialog}=context;
  dom.window.fetch=async(url,options)=>{assert.equal(url,'https://private.example.test/put');assert.equal(options.credentials,'omit');assert.equal(options.method,'PUT');return new Response(null,{status:200});};
  account(1);await tick();
  document.querySelector('[data-avatar-open]').click();
  assert.equal(dialog.open,true);
  choose(new dom.window.File(['bad'],'bad.html',{type:'text/html'}));
  assert.equal(document.querySelector('[data-avatar-save]').disabled,true);
  assert.equal(calls.length,1);
  choose(new dom.window.File(['image'],'sample.png',{type:'image/png'}));
  assert.equal(document.querySelector('[data-avatar-save]').disabled,false);
  document.querySelector('[data-avatar-save]').click();
  for(let i=0;i<8;i++)await tick();
  assert.equal(dialog.open,false);
  assert.equal(document.querySelector('[data-avatar-image]').src,'https://private.example.test/image');
  const started=calls.find(c=>c.url==='/api/auth/avatar/uploads');
  assert.deepEqual(JSON.parse(started.options.body),{mime_type:'image/png',size_bytes:5});
  account(null);
  assert.equal(document.querySelector('[data-avatar-image]').hidden,true);
  assert.equal(document.querySelector('.account-avatar svg').hasAttribute('hidden'), false);
});

// Đổi phiên giữa lúc tải ảnh để phát hiện ảnh cũ gắn nhầm sang tài khoản mới.
test('avatar: đổi tài khoản trong khi upload không hoàn tất ảnh dưới phiên mới',async t=>{
  let release;
  const pending=new Promise(resolve=>{release=resolve;});
  let completed=0;
  const {dom,document,account,choose}=await setup(t,async url=>{
    if(url==='/api/auth/avatar')return Response.json({success:true,data:{url:null}});
    if(url==='/api/auth/avatar/uploads')return Response.json({success:true,data:{file_id:24,upload_url:'https://private.example.test/put',upload_method:'PUT',upload_headers:{}}});
    completed++;return Response.json({success:true,data:{avatarChanged:true}});
  });
  dom.window.fetch=()=>pending;
  account(1);await tick();
  document.querySelector('[data-avatar-open]').click();
  choose(new dom.window.File(['image'],'sample.png',{type:'image/png'}));
  document.querySelector('[data-avatar-save]').click();await tick();
  account(2);release(new Response(null,{status:200}));
  for(let i=0;i<5;i++)await tick();
  assert.equal(completed,0);
  assert.equal(document.querySelector('[data-avatar-image]').hidden,true);
});

// Kiểm tra ảnh hiển thị theo hồ sơ mà trang vừa nhận.
test('avatar chỉ hiển thị tải theo profile một lần và trở về fallback khi hết phiên', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return Response.json({ success: true, data: { url: 'https://private.example.test/avatar' } });
  });
  const dom = new JSDOM(
    '<a data-account-entry><span><img data-avatar-image alt="" hidden><svg></svg></span></a>',
    { url: 'https://memoria.test/admin.html' }
  );
  t.after(() => dom.window.close());
  const { mountAccountAvatarDisplay } = await import(
    pathToFileURL(path.join(__dirname, '../../js/account/avatar.js')).href
  );
  mountAccountAvatarDisplay(dom.window.document);
  mountAccountAvatarDisplay(dom.window.document);
  const profile = id => dom.window.document.dispatchEvent(
    new dom.window.CustomEvent('memoria:account-profile', { detail: id ? { id } : null })
  );
  profile(7);
  profile(7);
  for (let i = 0; i < 4; i++) await tick();

  const image = dom.window.document.querySelector('[data-avatar-image]');
  const fallback = dom.window.document.querySelector('svg');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/auth/avatar');
  assert.equal(image.src, 'https://private.example.test/avatar');
  assert.equal(image.hidden, false);
  assert.equal(fallback.hidden, true);

  profile(null);
  assert.equal(image.hidden, true);
  assert.equal(fallback.hidden, false);
});
