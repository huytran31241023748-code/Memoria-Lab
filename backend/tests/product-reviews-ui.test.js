const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');
const script = () => readFileSync(resolve(__dirname, '../../js/reviews/product-reviews.js'), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 30));

// Mô phỏng phản hồi có dữ liệu để đối chiếu số sao và nội dung nhận xét.
test('hiển thị sao và nhận xét thật trong vị trí Review, không thực thi nội dung khách', async t => {
  const dom = new JSDOM('<div data-review-mount></div>', {url:'https://memoria.test/product-detail.html?id=7',runScripts:'outside-only'});
  t.after(() => dom.window.close());
  dom.window.fetch = async url => {
    assert.equal(url, '/api/reviews/products/7?page=1&limit=10');
    return {ok:true,json:async()=>({success:true,data:{review_count:1,average_rating:4.5,page:1,limit:10,total:1,reviews:[{display_name:'<img src=x>',rating:5,comment:'<script>bad</script>',admin_reply:'<b>Cảm ơn</b>'}]}})};
  };
  dom.window.eval(script());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  await tick();
  const mount=dom.window.document.querySelector('[data-review-mount]');
  assert.match(mount.textContent,/4,5/);
  assert.match(mount.textContent,/<script>bad<\/script>/);
  assert.match(mount.textContent,/5\s*\/\s*5/);
  assert.match(mount.textContent,/Memoria Lab phản hồi: <b>Cảm ơn<\/b>/);
  assert.equal(mount.querySelector('b'),null);
  assert.equal(mount.querySelector('script, img'),null);
});

// Phân biệt danh sách rỗng với trường hợp chưa tải được dữ liệu.
test('phân biệt sản phẩm chưa có đánh giá với lỗi tải và cho phép thử lại', async t => {
  const dom = new JSDOM('<div data-review-mount></div>', {url:'https://memoria.test/product-detail.html?id=1',runScripts:'outside-only'});
  t.after(() => dom.window.close());
  let count=0;
  dom.window.fetch=async()=>++count===1 ? {ok:false} : {ok:true,json:async()=>({success:true,data:{review_count:0,average_rating:0,page:1,limit:10,total:0,reviews:[]}})};
  dom.window.eval(script());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  await tick();
  const mount=dom.window.document.querySelector('[data-review-mount]');
  assert.match(mount.textContent,/Không tải được/);
  mount.querySelector('button').click();
  await tick();
  assert.match(mount.textContent,/Chưa có đánh giá/);
});
