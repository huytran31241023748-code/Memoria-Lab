// Kiểm tra giao diện tài nguyên bằng JSDOM/API giả lập, nhất là đổi file giữa lúc upload và phản hồi cũ.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {JSDOM}=require('jsdom');

// Tách DOM, fetch và file giả cho mỗi ca để kiểm tra thứ tự phản hồi upload mà không chạm R2.
async function uploadForm(t) {
 const root=join(__dirname,'../..');
 const dom=new JSDOM(readFileSync(join(root,'admin.html'),'utf8'),{url:'http://localhost/admin.html#assets'});
 t.after(()=>dom.window.close());
 const panel=dom.window.document.querySelector('[data-admin-panel="assets"]');panel.hidden=false;
 const {manageAdminAssets}=await import(pathToFileURL(join(root,'js/admin/assets.js')));
 const content=panel.querySelector('#admin-assets-content');
 const saved=[];
 manageAdminAssets(content,async(resource,options)=>{
  if(resource.startsWith('admin/assets?'))return {success:true,data:{items:[],total:0,summary:{total:0}}};
  saved.push(JSON.parse(options.body));throw Error('Lỗi lưu mô phỏng; hãy thử lại.');
 });
 const dialog=content.querySelector('[data-dialog]');
 dialog.showModal=()=>dialog.setAttribute('open','');
 content.querySelector('[data-add]').click();
 const form=content.querySelector('[data-form]');
 form.elements.type.value='sticker';form.elements.name.value='Sticker thử';form.elements.code.value='STK_TEST';
 const selectFile=name=>{
  const file=name?new dom.window.File(['file'],name,{type:'image/png'}):undefined;
  Object.defineProperty(form.elements.file,'files',{configurable:true,value:file?[file]:[]});
  form.elements.file.dispatchEvent(new dom.window.Event('change',{bubbles:true}));return file;
 };
 const submit=async()=>{form.dispatchEvent(new dom.window.Event('submit',{cancelable:true,bubbles:true}));await new Promise(setImmediate);};
 return {dom,form,saved,selectFile,submit};
}

test('retry after choosing a different file uploads and saves that new file; clearing selection discards cached upload',async t=>{
 const {saved,selectFile,submit}=await uploadForm(t);
 const uploads=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/admin/assets/upload');uploads.push(options.body.name);
  return Response.json({success:true,data:{file_id:100+uploads.length}});
 });
 selectFile('first.png');await submit();
 await submit(); // Nếu vẫn chọn cùng tệp, dùng lại tệp đã tải khi thử lưu lại sau lỗi.
 selectFile('second.png');await submit();
 selectFile(null);await submit();
 assert.deepEqual(uploads,['first.png','second.png']);
 assert.deepEqual(saved.map(body=>body.file_id),[101,101,102,null]);
});

test('changing selection while upload is pending prevents saving the obsolete file',async t=>{
 const {saved,selectFile,submit,form}=await uploadForm(t);
 let finish;
 t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>{finish=resolve;}));
 selectFile('first.png');await submit();
 selectFile('second.png');
 finish(Response.json({success:true,data:{file_id:101}}));
 await new Promise(setImmediate);
 assert.equal(saved.length,0);
 assert.match(form.querySelector('[data-form-error]').textContent,/File đã thay đổi/);
});

test('Assets UI keeps latest filter result and mounts one request listener',async t=>{
 const root=join(__dirname,'../..');
 const dom=new JSDOM(readFileSync(join(root,'admin.html'),'utf8'),{url:'http://localhost/admin.html#assets'});
 t.after(()=>dom.window.close());
 const panel=dom.window.document.querySelector('[data-admin-panel="assets"]');panel.hidden=false;
 const {manageAdminAssets}=await import(pathToFileURL(join(root,'js/admin/assets.js')));
 const requests=[];
 const request=(resource,options)=>new Promise(resolve=>requests.push({resource,options,resolve}));
 const content=panel.querySelector('#admin-assets-content');
 manageAdminAssets(content,request);
 manageAdminAssets(content,request);
 assert.equal(requests.length,1);
 content.querySelector('[data-type="sticker"]').click();
 assert.equal(requests.length,2);
 assert.match(requests[1].resource,/type=sticker/);
 const item={id:8,code:'STK_NEW',name:'Tên sticker kiểm tra',type:'sticker',is_active:true,
  updated_at:'2026-12-12T10:00:00Z',product_labels:'SP1:1'};
 requests[1].resolve({success:true,data:{items:[item],total:1,summary:{total:1,active:1,inactive:0}}});
 await new Promise(setImmediate);
 assert.match(content.querySelector('[data-cards]').textContent,/Tên sticker kiểm tra/);
 requests[0].resolve({success:true,data:{items:[],total:0,summary:{total:0,active:0,inactive:0}}});
 await new Promise(setImmediate);
 assert.match(content.querySelector('[data-cards]').textContent,/Tên sticker kiểm tra/);
 assert.equal(content.querySelector('[data-results]').hidden,false);
 const search=content.querySelector('#admin-assets-search');
 assert.equal(content.querySelector('[data-search-form] label'),null);
 search.value='STK_NEW';
 content.querySelector('.admin-assets-search-submit').click();
 assert.equal(requests.length,3);
 assert.match(requests[2].resource,/search=STK_NEW/);
 requests[2].resolve({success:true,data:{items:[],total:0,summary:{total:1,active:1,inactive:0}}});
 await new Promise(setImmediate);
 assert.equal(content.querySelector('[data-empty-title]').textContent,'Không tìm thấy tài nguyên');
});

test('Assets detail drawer traps focus and restores it on Escape',async t=>{
 const root=join(__dirname,'../..');
 const dom=new JSDOM(readFileSync(join(root,'admin.html'),'utf8'),{url:'http://localhost/admin.html#assets'});
 t.after(()=>dom.window.close());
 const panel=dom.window.document.querySelector('[data-admin-panel="assets"]');panel.hidden=false;
 const {manageAdminAssets}=await import(pathToFileURL(join(root,'js/admin/assets.js')));
 const item={id:8,code:'STK_NEW',name:'Sticker',type:'sticker',is_active:true,
  updated_at:'2026-12-12T10:00:00Z',products:[]};
 const request=async resource=>({success:true,data:resource.startsWith('admin/assets?')?
  {items:[item],total:1,summary:{total:1,active:1,inactive:0}}:item});
 const content=panel.querySelector('#admin-assets-content');manageAdminAssets(content,request);
 await new Promise(setImmediate);
 const trigger=content.querySelector('[data-cards] button');trigger.focus();trigger.click();
 await new Promise(setImmediate);
 const drawer=content.querySelector('[data-drawer]');
 const first=drawer.querySelector('[data-drawer-close]');
 const last=drawer.querySelector('[data-edit]');
 assert.equal(dom.window.document.activeElement,first);
 last.focus();last.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));
 assert.equal(dom.window.document.activeElement,first);
 first.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));
 assert.equal(dom.window.document.activeElement,last);
 last.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
 assert.equal(drawer.hidden,true);
 assert.equal(dom.window.document.activeElement,trigger);
});
