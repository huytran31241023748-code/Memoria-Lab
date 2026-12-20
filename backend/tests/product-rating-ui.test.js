const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');

// Dựng nhiều sản phẩm để đối chiếu điểm hiển thị bên cạnh từng mức giá.
test('điểm review theo sản phẩm cập nhật cạnh giá, lọc lại và phân biệt lỗi với chưa đánh giá', async t => {
  const dom = new JSDOM('<div id="product-list"><article class="product-card" data-product-id="1"><p class="product-card__price">100</p></article><article class="product-card" data-product-id="2"><p class="product-card__price">200</p></article><article class="product-card" data-product-id="3"><p class="product-card__price">300</p></article></div>', {url:'https://example.test/products.html',runScripts:'outside-only'});
  t.after(() => dom.window.close());
  dom.window.fetch = async url => {
    if (url.includes('/1?')) return {ok:true,json:async()=>({success:true,data:{review_count:2,average_rating:4.56}})};
    if (url.includes('/2?')) return {ok:true,json:async()=>({success:true,data:{review_count:0,average_rating:0}})};
    return {ok:false};
  };
  dom.window.eval(readFileSync(resolve(__dirname,'../../js/reviews/product-rating.js'),'utf8'));
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  await new Promise(r=>setTimeout(r,30));
  const cards=dom.window.document.querySelectorAll('.product-card');
  assert.match(cards[0].textContent,/★\s*4,6/);
  assert.match(cards[1].textContent,/Chưa có đánh giá/);
  assert.doesNotMatch(cards[2].textContent,/Chưa có đánh giá/);
  const replacement=cards[0].cloneNode(true);
  replacement.querySelector('.product-rating').remove();
  delete replacement.querySelector('.product-card__price').dataset.ratingMounted;
  cards[0].replaceWith(replacement);
  await new Promise(r=>setTimeout(r,30));
  assert.match(replacement.textContent,/★\s*4,6/);
});

// Kiểm tra điểm còn hiển thị khi trang chi tiết cập nhật lại giá.
test('điểm trang chi tiết không bị mất khi lựa chọn sản phẩm cập nhật giá', async t => {
  const dom = new JSDOM('<div class="product-info"><p class="product-price">100</p></div>', {url:'https://example.test/product-detail.html?id=5',runScripts:'outside-only'});
  t.after(() => dom.window.close());
  dom.window.fetch = async()=>({ok:true,json:async()=>({success:true,data:{review_count:1,average_rating:5}})});
  dom.window.eval(readFileSync(resolve(__dirname,'../../js/reviews/product-rating.js'),'utf8'));
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  await new Promise(r=>setTimeout(r,30));
  dom.window.document.querySelector('.product-price').textContent='200';
  assert.match(dom.window.document.querySelector('.product-info').textContent,/★\s*5,0/);
});
