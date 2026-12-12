const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {JSDOM} = require('jsdom');

test('gửi chỉ có sao, không nhập nhận xét hay ảnh', async t => {
  const {openReviewDialog} = await import(pathToFileURL(resolve(__dirname,'../../js/order-history/review-dialog.js')).href);
  const dom = new JSDOM('<main></main>',{url:'https://memoria.test/account.html#orders/4'});
  t.after(()=>dom.window.close());
  let body;
  openReviewDialog(dom.window.document,{order_id:4,order_code:'ML-4'},{order_item_id:9,product_id:3,product_name:'Thiệp'}, {request:async(_url,options)=>{body=JSON.parse(options.body);return {success:true,data:{review_id:7,rating:5,comment:''}};}});
  const dialog=dom.window.document.querySelector('[role="dialog"]');
  assert.equal(dialog.querySelector('textarea').required,false);
  dialog.querySelector('input[value="5"]').checked=true;
  dialog.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  await new Promise(r=>setImmediate(r));
  assert.deepEqual(body,{order_item_id:9,rating:5,comment:''});
});

test('popup gửi đúng sao và nhận xét theo dòng đơn, báo thành công sau phản hồi', async t => {
  const {openReviewDialog} = await import(pathToFileURL(resolve(__dirname,'../../js/order-history/review-dialog.js')).href);
  const dom = new JSDOM('<main></main>',{url:'https://memoria.test/account.html#orders/4'});
  t.after(()=>dom.window.close());
  let sent, saved;
  const request=async(path, options)=>{sent={path,body:JSON.parse(options.body)};return {success:true,data:{review_id:7,order_item_id:9,rating:4,comment:'Đẹp'}};};
  openReviewDialog(dom.window.document,{order_id:4,order_code:'ML-4'},{order_item_id:9,product_id:3,product_name:'Thiệp'}, {request,onSaved:r=>saved=r});
  const dialog=dom.window.document.querySelector('[role="dialog"]');
  dialog.querySelector('input[value="4"]').checked=true;
  dialog.querySelector('textarea').value='Đẹp';
  dialog.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  await new Promise(r=>setImmediate(r));
  assert.deepEqual(sent,{path:'reviews/products/3',body:{order_item_id:9,rating:4,comment:'Đẹp'}});
  assert.equal(saved.review_id,7);
  assert.match(dom.window.document.body.textContent,/đánh giá đã được ghi nhận/i);
});

test('popup tải ảnh qua upload hai bước trước khi gắn file vào review', async t => {
  const {openReviewDialog} = await import(pathToFileURL(resolve(__dirname,'../../js/order-history/review-dialog.js')).href);
  const dom=new JSDOM('<main></main>',{url:'https://memoria.test/account.html#orders/4'});
  t.after(()=>dom.window.close());
  const calls=[];
  const request=async(path,options)=>{
    calls.push([path,JSON.parse(options.body)]);
    if(path==='uploads')return {success:true,data:{file_id:12,upload_url:'https://storage.test/put',upload_method:'PUT',upload_headers:{'Content-Type':'image/png'}}};
    if(path==='uploads/12/complete')return {success:true,data:{file_id:12,status:'ready'}};
    return {success:true,data:{review_id:3,order_item_id:9,rating:5,comment:'Đẹp',image_ids:[12]}};
  };
  dom.window.fetch=async()=>({ok:true});
  openReviewDialog(dom.window.document,{order_id:4,order_code:'ML-4'},{order_item_id:9,product_id:3,product_name:'Thiệp'},{request});
  const dialog=dom.window.document.querySelector('[role="dialog"]');
  const file=new dom.window.File(['img'],'photo.png',{type:'image/png'});
  Object.defineProperty(dialog.querySelector('input[type=file]'),'files',{value:[file]});
  dialog.querySelector('input[type=file]').dispatchEvent(new dom.window.Event('change'));
  dialog.querySelector('input[value="5"]').checked=true;
  dialog.querySelector('textarea').value='Đẹp';
  dialog.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));
  assert.deepEqual(calls.map(x=>x[0]),['uploads','uploads/12/complete','reviews/products/3']);
  assert.deepEqual(calls[2][1].file_ids,[12]);
});
