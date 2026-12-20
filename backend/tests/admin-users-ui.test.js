const {test}=require('node:test'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const user={user_id:5,display_name:'Nguyễn Minh Anh',email:'qa@example.test',phone:'0901234567',role:'customer',status:'active',created_at:'2026-12-12',password_hash:'MUST_NOT_RENDER'};
const envelope=(users=[user],extra={})=>({success:true,data:{users:users.map(u=>({...u})),page:1,limit:20,total:users.length,...extra}});
const tick=()=>new Promise(r=>setImmediate(r));
// Tạo môi trường trình duyệt riêng cho mỗi ca và thay API bằng hàm mô phỏng.
async function setup(t,request){const dom=new JSDOM('<section data-admin-panel="users"><div id="admin-users-content"></div></section>',{url:'http://localhost/admin.html#users'});t.after(()=>dom.window.close());const root=dom.window.document.querySelector('#admin-users-content');const {manageAdminUsers}=await import('../../js/admin/users.js');const app=manageAdminUsers({root,request});t.after(()=>app.dispose());return{dom,root,app};}
test('Users uses global API total only; table/cards are safe and expose supported fields',async t=>{
 const {root,app}=await setup(t,async()=>envelope([{...user,display_name:'Khách <script>x</script>'}],{total:128}));await app.load();assert.equal(root.querySelector('[data-au-total]').textContent,'128');assert.equal(root.querySelectorAll('.au-stat').length,1);assert.ok(root.querySelector('table'));assert.ok(root.querySelector('.au-cards'));assert.match(root.textContent,/ND005/);assert.match(root.textContent,/12\/12\/2026/);assert.match(root.textContent,/<script>x<\/script>/);assert.equal(root.querySelector('script'),null);assert.doesNotMatch(root.textContent,/MUST_NOT_RENDER|Mật khẩu/);assert.equal(root.querySelector('select'),null);
});
test('Users quick view uses existing data without requesting details and shows initial avatar/status',async t=>{
 let calls=0;const {root,app}=await setup(t,async()=>{calls++;return envelope();});await app.load();root.querySelector('[data-au-view="5"]').click();const modal=root.querySelector('[data-au-detail]');assert.ok(modal.open);assert.match(modal.textContent,/Nguyễn Minh Anh/);assert.match(modal.textContent,/0901234567/);assert.match(modal.textContent,/Hoạt động/);assert.equal(modal.querySelector('.au-avatar').textContent,'A');assert.doesNotMatch(modal.textContent,/Mật khẩu|MUST_NOT_RENDER|đăng nhập cuối/);assert.equal(calls,1);root.querySelector('[data-au-detail-close]').click();assert.equal(modal.open,false);
});
// Kiểm tra số trang yêu cầu thay vì chỉ chia các hàng đã có trên màn hình.
test('Users pagination requests server pages, honors total, and shows bounds',async t=>{
 const calls=[];const {root,app}=await setup(t,async path=>{calls.push(path);return envelope([user],{total:21});});await app.load();assert.equal(calls[0],'admin/users?page=1&limit=20');assert.equal(root.querySelector('[data-au-prev]').disabled,true);root.querySelector('[data-au-next]').click();await tick();assert.match(calls.at(-1),/page=2&limit=20/);assert.equal(root.querySelector('[data-au-next]').disabled,true);root.querySelector('[data-au-prev]').click();await tick();assert.match(calls.at(-1),/page=1&limit=20/);
});
// Thử cả hủy và đồng ý để bảo đảm chỉ gửi thay đổi sau khi xác nhận.
test('Users lock requires confirmation; cancel sends no PATCH',async t=>{
 const calls=[];const {root,app}=await setup(t,async(path,opts)=>{if(opts?.method)calls.push(path);return envelope();});await app.load();root.querySelector('[data-au-status="5"]').click();const dialog=root.querySelector('[data-au-confirm]');assert.ok(dialog.open);assert.match(dialog.textContent,/thu hồi/);assert.equal(calls.length,0);root.querySelector('[data-au-cancel]').click();assert.equal(dialog.open,false);assert.equal(calls.length,0);assert.match(root.querySelector('.au-table-wrap').textContent,/Hoạt động/);
});
test('Users confirmed PATCH updates table/cards/quick view only after matching API success',async t=>{
 let resolveSave;const calls=[];const {root,app}=await setup(t,async(path,opts)=>{if(opts?.method){calls.push({path,opts});return new Promise(r=>resolveSave=r);}return envelope();});await app.load();root.querySelector('[data-au-view="5"]').click();root.querySelector('[data-au-detail] [data-au-status]').click();root.querySelector('[data-au-confirm-save]').click();assert.equal(root.querySelector('[data-au-confirm-save]').disabled,true);assert.match(root.textContent,/Đang cập nhật/);assert.match(root.querySelector('.au-table-wrap').textContent,/Hoạt động/);assert.equal(calls[0].path,'admin/users/5/status');assert.equal(calls[0].opts.method,'PATCH');assert.deepEqual(JSON.parse(calls[0].opts.body),{status:'locked'});
 resolveSave({success:true,data:{user_id:5,status:'locked'}});await tick();assert.equal(root.querySelector('[data-au-confirm]').open,false);for(const selector of ['.au-table-wrap','.au-cards','[data-au-detail]'])assert.match(root.querySelector(selector).textContent,/Đã khóa/);assert.match(root.textContent,/Đã khóa tài khoản/);
});
test('Users unlock uses active and supports the mobile card action',async t=>{
 let update;const {root,app}=await setup(t,async(path,opts)=>{if(opts?.method){update=JSON.parse(opts.body);return{success:true,data:{user_id:5,status:'active'}};}return envelope([{...user,status:'locked'}]);});await app.load();root.querySelector('.au-cards [data-au-status]').click();root.querySelector('[data-au-confirm-save]').click();await tick();assert.deepEqual(update,{status:'active'});assert.match(root.querySelector('.au-cards').textContent,/Hoạt động/);
});
for(const mismatch of [false,true])test(`Users mutation ${mismatch?'mismatched payload':'failure'} keeps status and exposes safe retry`,async t=>{
 const {root,app}=await setup(t,async(path,opts)=>{if(opts?.method){if(mismatch)return{success:true,data:{user_id:6,status:'locked'}};throw Object.assign(Error('SQL_SECRET'),{status:503});}return envelope();});await app.load();root.querySelector('[data-au-status]').click();root.querySelector('[data-au-confirm-save]').click();await tick();assert.equal(root.querySelector('[data-au-confirm]').open,true);assert.match(root.querySelector('[data-au-confirm]').textContent,/Không cập nhật được/);assert.doesNotMatch(root.textContent,/SQL_SECRET/);assert.match(root.querySelector('.au-table-wrap').textContent,/Hoạt động/);assert.equal(root.querySelector('[data-au-confirm-save]').disabled,false);
});
for(const [status,message]of [[401,'đăng nhập'],[403,'quyền'],[503,'Không tải được']])test(`Users list failure ${status} offers retry without fake totals`,async t=>{
 let fail=true;const {root,app}=await setup(t,async()=>{if(fail)throw Object.assign(Error('SQL_SECRET'),{status});return envelope();});await app.load();assert.match(root.textContent,new RegExp(message));assert.equal(root.querySelector('[data-au-total]').textContent,'—');assert.doesNotMatch(root.textContent,/SQL_SECRET/);fail=false;root.querySelector('[data-au-retry]').click();await tick();assert.ok(root.querySelector('[data-au-view]'));
});
// Kiểm tra lúc chờ dữ liệu, danh sách rỗng và phản hồi đến sai thứ tự.
test('Users loading skeleton and empty state do not fabricate accounts',async t=>{
 let resolve;const {root,app}=await setup(t,()=>new Promise(r=>resolve=r));const pending=app.load();assert.ok(root.querySelector('[data-au-skeleton]'));assert.equal(root.getAttribute('aria-busy'),'true');resolve(envelope([]));await pending;assert.match(root.textContent,/Chưa có tài khoản/);assert.equal(root.querySelector('[data-au-total]').textContent,'0');assert.equal(root.querySelector('[data-au-status]'),null);
});
test('Users ignores old responses when a new load finishes first',async t=>{
 const pending=[];const {root,app}=await setup(t,()=>new Promise(r=>pending.push(r)));const first=app.load(),second=app.load();pending[1](envelope([{...user,display_name:'Mới'}]));await second;pending[0](envelope([{...user,display_name:'Cũ'}]));await first;assert.match(root.textContent,/Mới/);assert.doesNotMatch(root.textContent,/Cũ/);
});
test('Users mounts lazily and does not double-bind shell activation',async t=>{
 const dom=new JSDOM('<section data-admin-panel="users" hidden><div id="admin-users-content"></div></section>');t.after(()=>dom.window.close());const {mountAdminUsers}=await import('../../js/admin/users.js');let calls=0;const request=async()=>{calls++;return envelope();};const app=mountAdminUsers(dom.window.document,request);t.after(()=>app.dispose());assert.equal(calls,0);mountAdminUsers(dom.window.document,request);const panel=dom.window.document.querySelector('section');panel.hidden=false;panel.dispatchEvent(new dom.window.CustomEvent('admin:pagechange',{bubbles:true}));await tick();assert.equal(calls,1);
});
// So sánh lúc nhập liên tục với lúc nhấn Enter để kiểm tra thời điểm gửi tìm kiếm.
test('Users search debounces on the server, resets page, keeps global total and clears',async t=>{
 const calls=[];const {root,dom,app}=await setup(t,async path=>{calls.push(path);const q=new URLSearchParams(path.split('?')[1]).get('q');return envelope([user],{total:q?1:23,total_all:23});});await app.load();root.querySelector('[data-au-next]').click();await tick();
 const input=root.querySelector('[data-au-search]');input.value='ND003';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));assert.equal(calls.length,2);await new Promise(r=>setTimeout(r,350));await tick();assert.match(calls.at(-1),/page=1/);assert.match(calls.at(-1),/q=ND003/);assert.equal(root.querySelector('[data-au-total]').textContent,'23');assert.match(root.querySelector('[data-au-count]').textContent,/trong 1/);
 input.value='';root.querySelector('[data-au-search-apply]').click();await tick();assert.equal(input.value,'');assert.doesNotMatch(calls.at(-1),/q=/);assert.equal(root.querySelector('[data-au-total]').textContent,'23');
});
test('Users search empty and pagination use matched total, not the system total',async t=>{
 const calls=[];const {root,dom,app}=await setup(t,async path=>{calls.push(path);const q=new URLSearchParams(path.split('?')[1]).get('q');return envelope(q==='missing'?[]:[user],{total:q==='missing'?0:21,total_all:128});});await app.load();const input=root.querySelector('[data-au-search]');input.value='QA';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,350));root.querySelector('[data-au-next]').click();await tick();assert.match(calls.at(-1),/page=2/);assert.match(calls.at(-1),/q=QA/);assert.equal(root.querySelector('[data-au-next]').disabled,true);assert.equal(root.querySelector('[data-au-total]').textContent,'128');input.value='missing';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,350));assert.match(root.textContent,/Không tìm thấy người dùng phù hợp/);assert.equal(root.querySelector('[data-au-total]').textContent,'128');
});
test('Users search icon and Enter apply immediately, reset page and cancel pending debounce',async t=>{
 const calls=[];const {root,dom,app}=await setup(t,async path=>{calls.push(path);return envelope([user],{total:21,total_all:23});});await app.load();root.querySelector('[data-au-next]').click();await tick();
 const input=root.querySelector('[data-au-search]');input.value='ND003';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));root.querySelector('[data-au-search-apply]').click();await tick();assert.match(calls.at(-1),/page=1&limit=20&q=ND003/);const count=calls.length;await new Promise(r=>setTimeout(r,350));assert.equal(calls.length,count);assert.equal(root.querySelector('[data-au-search-clear]'),null);
 input.value='email';root.querySelector('[data-au-search-form]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.match(calls.at(-1),/q=email/);
});

// Thử tương thích với API cũ chưa trả tổng số tài khoản toàn hệ thống.
test('Legacy Users API without total_all keeps list and pages usable and does not send q',async t=>{
 const calls=[];const {root,dom,app}=await setup(t,async path=>{calls.push(path);return envelope([user],{total:41});});
 await app.load();assert.ok(root.querySelector('table'));assert.equal(root.querySelector('[data-au-search]').disabled,true);
 root.querySelector('[data-au-next]').click();await tick();assert.match(calls.at(-1),/page=2/);assert.doesNotMatch(calls.at(-1),/[?&]q=/);
 assert.equal(root.querySelector('[data-au-total]').textContent,'41');
});

test('Users does not enable global search before backend capability is known',async t=>{
 const {root,app}=await setup(t,async()=>envelope());assert.equal(root.querySelector('[data-au-search]').disabled,true);
 await app.load();assert.equal(root.querySelector('[data-au-search]').disabled,true);
});

// Khi khách tự xóa, lần đọc kế tiếp phải dọn cả bảng, thẻ và phân trang.
test('Danh sách đang mở tự bỏ khách đã xóa và cập nhật tổng số',async t=>{
  const dom=new JSDOM('<section data-admin-panel="users"><div id="admin-users-content"></div></section>',{pretendToBeVisual:true});
  t.after(()=>dom.window.close());
  const {document:doc}=dom.window;
  const {mountAdminUsers}=await import('../../js/admin/users.js');
  let refresh, calls=0;
  // Chủ động gọi hàm làm mới để kiểm tra từng trạng thái mà không chờ 30 giây.
  dom.window.setInterval=(fn,ms)=>{assert.equal(ms,30000);refresh=fn;return 1;};
  const app=mountAdminUsers(doc,async()=>envelope(++calls===1?[user]:[]));
  t.after(()=>app.dispose());
  await tick();
  assert.ok(doc.querySelector('[data-au-view]'));
  doc.querySelector('[data-au-view]').click();
  refresh(); await tick();
  assert.equal(calls,1);
  doc.querySelector('[data-au-detail-close]').click();
  refresh(); await tick();
  assert.equal(doc.querySelector('[data-au-total]').textContent,'0');
  assert.equal(doc.querySelector('[data-au-view]'),null);
  assert.ok(doc.querySelector('[data-au-pagination]').hidden);
  refresh(); await tick();
  assert.equal(calls,2);
  doc.dispatchEvent(new dom.window.Event('pointerdown'));
  doc.querySelector('section').hidden=true;
  refresh(); await tick();
  assert.equal(calls,2);
});
