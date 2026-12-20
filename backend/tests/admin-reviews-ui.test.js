const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fixture={review_id:4,product_id:1,product_name:'Photostrip',display_name:'Khách <img src=x onerror=alert(1)>',rating:4,comment:'Nhận xét đầy đủ <script>x</script>',status:'visible',created_at:'2026-12-12T08:00:00Z',admin_reply:'Phản hồi cũ',image_ids:[20,'oops',-1]};
const envelope=(reviews=[fixture],extra={})=>({success:true,data:{reviews:reviews.map(row=>({...row,image_ids:[...(row.image_ids||[])]})),total:reviews.length,page:1,limit:6,...extra}});
const tick=()=>new Promise(r=>setImmediate(r));
// Dựng trang quản trị giả lập và thay hàm gửi yêu cầu cho từng tình huống.
async function setup(t,request){const dom=new JSDOM('<section data-admin-panel="reviews"><div id="admin-reviews-content"></div></section>',{url:'http://localhost/admin.html#reviews'});t.after(()=>dom.window.close());const root=dom.window.document.querySelector('#admin-reviews-content');const module=await import('../../js/admin/reviews.js');const app=module.manageAdminReviews({root,request});t.after(()=>app.dispose());return{dom,root,app};}
test('Reviews renders two panes, safe full details, dates, stars and only protected image IDs',async t=>{
 const {root,app}=await setup(t,async()=>envelope());await app.load();
 assert.ok(root.querySelector('[data-review-list]'));assert.ok(root.querySelector('[data-review-detail]'));
 assert.match(root.textContent,/12\/12\/2026/);assert.match(root.textContent,/<script>x<\/script>/);assert.equal(root.querySelector('script'),null);
 assert.equal(root.querySelectorAll('[data-review-images] img').length,1);assert.equal(root.querySelector('img').getAttribute('src'),'/api/admin/reviews/images/20');
 assert.equal(root.querySelector('[data-review-rating]').getAttribute('aria-label'),'4 trên 5 sao');
 root.querySelector('img').dispatchEvent(new root.ownerDocument.defaultView.Event('error'));assert.match(root.textContent,/Không tải được ảnh/);
});
// Đối chiếu bộ lọc trên giao diện với tham số truy vấn gửi đến máy chủ.
test('Reviews filters use server product/status, reset page and provide real pagination',async t=>{
 const calls=[];const {root,dom,app}=await setup(t,async path=>{calls.push(path);return envelope([fixture],{total:12,limit:6});});await app.load();
 const select=root.querySelector('[data-review-product]');select.value='1';select.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await tick();
 assert.match(calls.at(-1),/product_id=1/);
 const status=root.querySelector('[data-review-status]');status.value='hidden';status.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await tick();assert.match(calls.at(-1),/status=hidden/);
 root.querySelector('[data-review-next]').click();await tick();assert.match(calls.at(-1),/page=2/);
 root.querySelector('[data-review-reset]').click();await tick();const listCall=calls.filter(path=>!path.includes('limit=50')).at(-1);assert.match(listCall,/page=1/);assert.doesNotMatch(listCall,/product_id|status=/);
});
// Trên màn hình nhỏ, chỉ mở chi tiết sau khi người dùng chọn một đánh giá.
test('Reviews mobile opens only by selection and returns to list with drafts preserved',async t=>{
 const other={...fixture,review_id:5,display_name:'Khách khác'};const {root,dom,app}=await setup(t,async()=>envelope([fixture,other]));await app.load();
 assert.equal(root.classList.contains('ar-detail-open'),false);root.querySelector('[data-review-select="4"]').click();assert.ok(root.classList.contains('ar-detail-open'));
 const input=root.querySelector('textarea');input.value='Bản nháp';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 root.querySelector('[data-review-back]').click();assert.equal(root.classList.contains('ar-detail-open'),false);root.querySelector('[data-review-select="5"]').click();root.querySelector('[data-review-back]').click();root.querySelector('[data-review-select="4"]').click();assert.equal(root.querySelector('textarea').value,'Bản nháp');
});
// Kiểm tra thao tác lưu phản hồi độc lập với thao tác ẩn hoặc hiện đánh giá.
test('Reviews reply saves separately, trims content and exposes saving state',async t=>{
 let resolveSave;const calls=[];const {root,dom,app}=await setup(t,async(path,opts)=>{if(opts?.method){calls.push({path,opts});return new Promise(r=>resolveSave=r);}return envelope();});await app.load();
 root.querySelector('textarea').value=' Cảm ơn bạn ';root.querySelector('form[data-review-reply]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
 assert.equal(root.querySelector('[data-review-save]').disabled,true);assert.match(root.textContent,/Đang lưu/);assert.equal(calls[0].path,'admin/reviews/4/reply');assert.equal(calls[0].opts.method,'PUT');assert.deepEqual(JSON.parse(calls[0].opts.body),{reply:'Cảm ơn bạn'});
 resolveSave({success:true,data:{review_id:4,admin_reply:'Cảm ơn bạn'}});await tick();assert.match(root.textContent,/Đã lưu phản hồi/);assert.equal(calls.length,1);
});
test('Reviews invalid reply never calls mutation; save failure retains draft without raw errors',async t=>{
 let mutations=0;const {root,dom,app}=await setup(t,async(path,opts)=>{if(opts?.method){mutations++;throw Object.assign(Error('SQL_SECRET'),{status:503});}return envelope();});await app.load();
 const submit=()=>root.querySelector('form[data-review-reply]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
 root.querySelector('textarea').value='  ';submit();await tick();assert.equal(mutations,0);
 root.querySelector('textarea').value='x'.repeat(1001);submit();await tick();assert.equal(mutations,0);
 root.querySelector('textarea').value='Giữ bản nháp';submit();await tick();assert.equal(mutations,1);assert.equal(root.querySelector('textarea').value,'Giữ bản nháp');assert.doesNotMatch(root.textContent,/SQL_SECRET/);assert.match(root.textContent,/Không lưu được/);
});
// Theo dõi yêu cầu cập nhật để phát hiện trường hợp gửi lặp.
test('Reviews status action sends PATCH only and preserves unsaved reply',async t=>{
 const calls=[];const {root,dom,app}=await setup(t,async(path,opts)=>{if(opts?.method){calls.push({path,opts});return{success:true,data:{review_id:4,status:'hidden'}};}return envelope();});await app.load();
 root.querySelector('textarea').value='Chưa lưu';root.querySelector('textarea').dispatchEvent(new dom.window.Event('input',{bubbles:true}));root.querySelector('[data-review-toggle]').click();await tick();
 assert.equal(calls.length,1);assert.equal(calls[0].path,'admin/reviews/4/status');assert.equal(calls[0].opts.method,'PATCH');assert.deepEqual(JSON.parse(calls[0].opts.body),{status:'hidden'});assert.match(root.textContent,/Đã ẩn/);assert.equal(root.querySelector('textarea').value,'Chưa lưu');
});
for(const [status,message]of [[401,'đăng nhập'],[403,'quyền'],[503,'Không tải được']])test(`Reviews error ${status} has safe retry`,async t=>{let fail=true;const {root,app}=await setup(t,async()=>{if(fail)throw Object.assign(Error('RAW_SQL'),{status});return envelope();});await app.load();assert.match(root.textContent,new RegExp(message));assert.doesNotMatch(root.textContent,/RAW_SQL/);fail=false;root.querySelector('[data-review-retry]').click();await tick();assert.ok(root.querySelector('[data-review-select]'));});
test('Reviews empty state and pending request keep list/detail consistent',async t=>{
 let resolve;const {root,app}=await setup(t,()=>new Promise(r=>resolve=r));const pending=app.load();assert.match(root.textContent,/Đang tải/);resolve(envelope([]));await pending;assert.match(root.textContent,/Chưa có đánh giá/);assert.equal(root.querySelector('[data-review-toggle]'),null);
});
// Cho phản hồi cũ về sau để kiểm tra danh sách vẫn theo bộ lọc mới nhất.
test('Reviews ignores stale responses after a newer filter request',async t=>{
 const pending=[];const {root,app}=await setup(t,path=>{if(path.includes('limit=50'))return Promise.resolve(envelope());return new Promise(r=>pending.push(r));});
 const first=app.load();await tick();const second=app.load();await tick();pending[1](envelope([{...fixture,display_name:'Mới'}]));await second;pending[0](envelope([{...fixture,display_name:'Cũ'}]));await first;assert.match(root.textContent,/Mới/);assert.doesNotMatch(root.textContent,/Cũ/);
});
test('Reviews mounts only on activation and binds once',async t=>{
 const dom=new JSDOM('<section data-admin-panel="reviews" hidden><div id="admin-reviews-content"></div></section>');t.after(()=>dom.window.close());const {mountAdminReviews}=await import('../../js/admin/reviews.js');let calls=0;const request=async()=>{calls++;return envelope([]);};
 const app=mountAdminReviews(dom.window.document,request);t.after(()=>app.dispose());assert.equal(calls,0);mountAdminReviews(dom.window.document,request);const panel=dom.window.document.querySelector('section');panel.hidden=false;panel.dispatchEvent(new dom.window.CustomEvent('admin:pagechange',{bubbles:true}));await tick();assert.equal(calls,1);
});
test('Reviews builds product filter from all Admin review pages including inactive products',async t=>{
 const other={...fixture,review_id:9,product_id:99,product_name:'Sản phẩm đã ngừng bán'};const {root,app}=await setup(t,async path=>{const q=new URLSearchParams(path.split('?')[1]);return q.get('limit')==='50'?envelope(q.get('page')==='1'?[fixture]:[other],{total:2}):envelope();});await app.load();assert.ok(root.querySelector('[data-review-product] option[value="99"]'));
});
// Khi cập nhật lỗi, giao diện phải giữ trạng thái đã được máy chủ xác nhận.
test('Reviews status failure leaves server status and unsaved text unchanged',async t=>{
 const {root,app}=await setup(t,async(path,opts)=>{if(opts?.method)throw Object.assign(Error('RAW_SQL'),{status:503});return envelope();});await app.load();root.querySelector('textarea').value='Giữ nguyên';root.querySelector('[data-review-toggle]').click();await tick();assert.match(root.textContent,/Không cập nhật được/);assert.doesNotMatch(root.textContent,/RAW_SQL/);assert.equal(root.querySelector('[data-review-toggle]').textContent,'Ẩn đánh giá');assert.equal(root.querySelector('textarea').value,'Giữ nguyên');assert.equal(root.querySelector('[data-review-toggle]').disabled,false);
});
test('Reviews status change removes a row excluded by the active filter',async t=>{
 let hidden=false;const {root,dom,app}=await setup(t,async(path,opts)=>{if(opts?.method){hidden=true;return{success:true};}return envelope(hidden&&path.includes('status=visible')?[]:[fixture]);});await app.load();const filter=root.querySelector('[data-review-status]');filter.value='visible';filter.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await tick();root.querySelector('[data-review-toggle]').click();await tick();assert.match(root.textContent,/Không tìm thấy đánh giá phù hợp/);assert.equal(root.querySelector('[data-review-toggle]'),null);
});
// Kiểm tra trang cuối khi số dòng phù hợp giảm sau thao tác kiểm duyệt.
test('Reviews clamps to the last available page when the dataset shrinks',async t=>{
 let shrunk=false;const {root,app}=await setup(t,async path=>{const q=new URLSearchParams(path.split('?')[1]);if(q.get('limit')==='50')return envelope();if(q.get('page')==='2'){shrunk=true;return envelope([],{total:1});}return envelope([fixture],{total:shrunk?1:12});});await app.load();root.querySelector('[data-review-next]').click();await tick();assert.match(root.querySelector('[data-review-count]').textContent,/Trang 1\/1/);assert.ok(root.querySelector('[data-review-select]'));
});

// Mô phỏng máy chủ cũ chưa hỗ trợ phản hồi để kiểm tra cách giữ nội dung đang soạn.
test('Legacy Reviews without reply support keeps list and status usable',async t=>{
 const legacy={...fixture};delete legacy.admin_reply;const calls=[];
 const {root,app}=await setup(t,async(path,options)=>{if(options?.method){calls.push(path);return {success:true,data:{review_id:4,status:'hidden'}};}return envelope([legacy]);});
 await app.load();assert.ok(root.querySelector('[data-review-select]'));
 assert.equal(root.querySelector('[data-review-save]').disabled,true);assert.equal(root.querySelector('textarea').disabled,true);
 assert.match(root.textContent,/Phản hồi.*chưa/);assert.equal(root.querySelector('[data-review-toggle]').disabled,false);
 root.querySelector('[data-review-toggle]').click();await tick();assert.deepEqual(calls,['admin/reviews/4/status']);assert.match(root.textContent,/Đã ẩn/);
});
for(const status of [404,501])test('Unavailable reply '+status+' keeps drafts and hide/show usable',async t=>{
 const {root,dom,app}=await setup(t,async(path,options)=>{if(options?.method==='PUT')throw Object.assign(Error('missing endpoint'),{status});if(options?.method==='PATCH')return {success:true,data:{review_id:4,status:'hidden'}};return envelope();});
 await app.load();root.querySelector('textarea').value='Bản nháp vẫn giữ';root.querySelector('[data-review-reply]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await tick();
 assert.match(root.textContent,/Phản hồi.*chưa/);assert.equal(root.querySelector('[data-review-save]').disabled,true);
 assert.equal(root.querySelector('[data-review-toggle]').disabled,false);root.querySelector('[data-review-toggle]').click();await tick();
 assert.match(root.textContent,/Đã ẩn/);assert.equal(root.querySelector('textarea').value,'Bản nháp vẫn giữ');
 root.querySelector('img').dispatchEvent(new dom.window.Event('error'));assert.match(root.textContent,/Không tải được ảnh/);assert.equal(root.querySelector('[data-review-toggle]').disabled,false);
});

test('Reviews statistics cover every Admin page and use visible ratings only', async t => {
 const all = Array.from({length:53}, (_,i) => ({...fixture,review_id:i+1,rating:i===52?1:5,status:i===52?'hidden':'visible',admin_reply:i<20?'Đã trả lời':null}));
 const {root,app}=await setup(t,async path=>{const q=new URLSearchParams(path.split('?')[1]);const size=Number(q.get('limit'));const start=(Number(q.get('page'))-1)*size;const matching=q.get('status')?all.filter(row=>row.status===q.get('status')):all;return envelope(matching.slice(start,start+size),{total:matching.length,limit:size});});
 await app.load();
 const stat=name=>root.querySelector(`[data-review-stat="${name}"]`).textContent;
 assert.equal(stat('total'),'53');assert.equal(stat('rating'),'5,0');assert.equal(stat('replied'),'20');assert.equal(stat('unreplied'),'33');
 root.querySelector('[data-review-status]').value='hidden';root.querySelector('[data-review-status]').dispatchEvent(new root.ownerDocument.defaultView.Event('change',{bubbles:true}));await tick();
 assert.equal(stat('total'),'53','global statistics do not use the filtered page total');assert.equal(root.querySelector('[data-review-list-total]').textContent,'1 đánh giá');
});

test('Reviews never presents partial, duplicate or legacy data as complete statistics', async t => {
 for (const mode of ['partial','duplicate','changed-total','legacy','rating']) {
  const legacy={...fixture};delete legacy.admin_reply;
  const {root,app}=await setup(t,async path=>{
   if(path.includes('limit=50')) {
    const later=new URLSearchParams(path.split('?')[1]).get('page')!=='1';
    if(mode==='partial'&&later)return envelope([],{total:2});
    if(mode==='changed-total')return envelope([{...fixture,review_id:later?5:4}],{total:later?1:2});
    return envelope(mode==='legacy'?[legacy]:mode==='rating'?[{...fixture,rating:null}]:[fixture],{total:mode==='partial'||mode==='duplicate'?2:1});
   }
   return envelope();
  });
  await app.load();assert.ok(root.querySelector('[data-review-select]'));
  if(mode==='legacy')assert.equal(root.querySelector('[data-review-stat="replied"]').textContent,'—');
  else if(mode==='rating')assert.equal(root.querySelector('[data-review-stat="rating"]').textContent,'—');
  else assert.equal(root.querySelector('[data-review-stat="total"]').textContent,'—');
  assert.match(root.querySelector('[data-review-stats-note]').textContent,/chưa|thiếu|đủ/i);
 }
});

test('Reviews empty statistics distinguish a real zero from missing average', async t => {
 let empty=false;
 const {root,app}=await setup(t,async()=>empty?envelope([]):envelope());await app.load();empty=true;await app.load();
 assert.equal(root.querySelector('[data-review-stat="total"]').textContent,'0');
 assert.equal(root.querySelector('[data-review-stat="rating"]').textContent,'—');
 assert.equal(root.querySelector('[data-review-stat="replied"]').textContent,'0');
 assert.equal(root.querySelector('[data-review-stat="unreplied"]').textContent,'0');
 root.querySelector('[data-review-status]').value='visible';root.querySelector('[data-review-status]').dispatchEvent(new root.ownerDocument.defaultView.Event('change',{bubbles:true}));await tick();
 assert.equal(root.querySelector('[data-review-stat="total"]').textContent,'0','empty refresh invalidates the older global snapshot');
});

test('Reviews statistics failures keep the usable list and never disclose stale totals on access errors', async t => {
 let denied=false;
 const {root,app}=await setup(t,async path=>{if(denied)throw Object.assign(Error('SECRET'),{status:403});if(path.includes('limit=50'))throw Object.assign(Error('SECRET'),{status:503});return envelope();});
 await app.load();assert.ok(root.querySelector('[data-review-select]'));assert.equal(root.querySelector('[data-review-stat="total"]').textContent,'—');
 denied=true;await app.load();assert.equal(root.querySelector('[data-review-select]'),null);assert.equal(root.querySelector('[data-review-stat="rating"]').textContent,'—');assert.doesNotMatch(root.textContent,/SECRET/);
});

test('Reviews saved replies update list badges, counts and character counter only after success', async t => {
 let finish;
 const {root,dom,app}=await setup(t,async(path,opts)=>opts?.method?new Promise(resolve=>finish=resolve):envelope([{...fixture,admin_reply:null}]));await app.load();
 const input=root.querySelector('textarea');input.value='Cảm ơn';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 assert.match(root.querySelector('[data-review-reply-count]').textContent,/6/);
 root.querySelector('[data-review-reply]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
 assert.equal(root.querySelector('[data-review-stat="replied"]').textContent,'0');
 finish({success:true});await tick();assert.equal(root.querySelector('[data-review-stat="replied"]').textContent,'1');assert.equal(root.querySelector('[data-review-stat="unreplied"]').textContent,'0');assert.match(root.querySelector('[data-review-list]').textContent,/Đã phản hồi/);
});
