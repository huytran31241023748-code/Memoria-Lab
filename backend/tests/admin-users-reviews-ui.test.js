const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {JSDOM} = require('jsdom');
const load = name => import(pathToFileURL(resolve(__dirname,'../../js/admin',name)).href);

// Đối chiếu nội dung hiển thị với dữ liệu người dùng do API giả lập trả về.
test('module người dùng hiển thị dữ liệu API an toàn và không lộ lỗi thô', async t => {
  const dom=new JSDOM('<div id="users"></div>'); t.after(()=>dom.window.close());
  const {manageAdminUsers}=await load('users.js');
  const root=dom.window.document.querySelector('#users');
  const mounted=manageAdminUsers({root,request:async()=>({success:true,data:{users:[{user_id:1,display_name:'<script>x</script>',email:'test@example.test',role:'customer',status:'active',created_at:'2026-12-10'}],page:1,limit:20,total:1}})});
  await mounted.load();
  assert.match(root.textContent,/<script>x<\/script>/);
  assert.match(root.textContent,/10\/12\/2026/);
  assert.equal(root.querySelector('script'),null);
});

// Mô phỏng danh sách đánh giá và theo dõi yêu cầu kiểm duyệt.
test('module đánh giá lấy dữ liệu thật và yêu cầu API ẩn đánh giá', async t => {
  const dom=new JSDOM('<div id="reviews"></div>'); t.after(()=>dom.window.close());
  const {manageAdminReviews}=await load('reviews.js');
  const root=dom.window.document.querySelector('#reviews'); let update;
  const request=async(path,opts)=>{
    if(opts?.method==='PATCH'){update={path,body:JSON.parse(opts.body)};return {success:true,data:{}};}
    return {success:true,data:{reviews:[{review_id:4,product_name:'Thiệp',display_name:'Khách',rating:5,comment:'Đẹp',status:'visible'}],page:1,limit:20,total:1}};
  };
  const mounted=manageAdminReviews({root,request});await mounted.load();
  assert.match(root.textContent,/Thiệp/);
  root.querySelector('[data-review-toggle]').click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(update,{path:'admin/reviews/4/status',body:{status:'hidden'}});
});

// Kiểm tra cả lần trả lời đầu và lần sửa nội dung đã lưu.
test('Admin gửi và sửa phản hồi bằng API, không diễn giải HTML', async t => {
  const dom = new JSDOM('<div id="reviews"></div>'); t.after(() => dom.window.close());
  const {manageAdminReviews} = await load('reviews.js');
  const root = dom.window.document.querySelector('#reviews'); let update;
  const request = async (path, opts) => {
    if (opts?.method === 'PUT') { update = {path, body: JSON.parse(opts.body)}; return {success: true}; }
    return {success:true, data:{reviews:[{review_id:4,product_name:'Thiệp',display_name:'Khách',rating:5,comment:'Đẹp',status:'visible',admin_reply:'<b>Xin chào</b>'}],limit:20,total:1}};
  };
  await manageAdminReviews({root, request}).load();
  assert.equal(root.querySelector('textarea').value, '<b>Xin chào</b>');
  assert.equal(root.querySelector('b'), null);
  root.querySelector('textarea').value = 'Cảm ơn bạn';
  root.querySelector('form').dispatchEvent(new dom.window.Event('submit', {bubbles:true, cancelable:true}));
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(update, {path:'admin/reviews/4/reply',body:{reply:'Cảm ơn bạn'}});
  assert.match(root.textContent, /Đã lưu phản hồi/);
});

// Phân biệt thao tác trên tài khoản hiện tại với tài khoản khác.
test('giao diện không cho Admin tự khóa nhưng vẫn cho khóa tài khoản khác', async t => {
  const dom=new JSDOM('<div id="users"></div>');t.after(()=>dom.window.close());
  const {manageAdminUsers}=await load('users.js');
  const root=dom.window.document.querySelector('#users');
  const app=manageAdminUsers({root,request:async()=>({success:true,data:{current_user_id:8,users:[{user_id:8,role:'admin',status:'active'},{user_id:9,role:'customer',status:'active'}],page:1,limit:20,total:2}})});
  await app.load();
  const buttons=root.querySelectorAll('tbody [data-au-status]');
  assert.equal(buttons[0].disabled,true);
  assert.match(buttons[0].title,/Không thể tự khóa/);
  assert.equal(buttons[1].disabled,false);
});
