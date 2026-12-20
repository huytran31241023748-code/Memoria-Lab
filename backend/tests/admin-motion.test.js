// Kiểm tra hiệu ứng đếm dùng đúng nhãn API và dừng đúng lúc đổi trang hoặc bật giảm chuyển động.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {JSDOM} = require("jsdom");

function fixture(t, reduce = false) {
  const dom = new JSDOM('<body class="admin-page"><main><section><strong>9.007.199.254.740.993 ₫</strong><progress max="100" value="37"></progress></section></main>');
  const win = dom.window;
  t.after(() => win.close());
  const frames = new Map();
  let next = 0;
  win.matchMedia = () => ({matches:reduce});
  win.requestAnimationFrame = fn => { frames.set(++next, fn); return next; };
  win.cancelAnimationFrame = id => frames.delete(id);
  return {node:win.document.querySelector("strong"), frames, tick(time) {
    const callbacks = [...frames.values()];
    frames.clear();
    for (const callback of callbacks) callback(time);
  }};
}

test("count-up reserves the API label and preserves exact VND after 800 ms", async t => {
  const {countUp} = await import("../../js/admin/motion.js");
  const {node, tick, frames} = fixture(t);
  const original = node.textContent;
  countUp(node, "9007199254740993", " ₫");
  assert.equal(node.firstChild.textContent, original);
  assert.equal(node.lastChild.getAttribute("aria-hidden"), "true");
  tick(0); tick(400);
  assert.equal(node.lastChild.textContent, "4.503.599.627.370.496 ₫");
  tick(800);
  assert.equal(node.textContent, original);
  assert.equal(frames.size, 0);
});

test("navigation during a count settles the original label", async t => {
  const {countUp} = await import("../../js/admin/motion.js");
  const {node,tick,frames} = fixture(t);
  const original = node.textContent;
  countUp(node, "9007199254740993", " ₫");
  node.parentNode.hidden = true;
  tick(16);
  assert.equal(node.textContent, original);
  assert.equal(frames.size, 0);
});

test("reduced motion and unavailable metrics schedule no visual updates", async t => {
  const {countUp,chartEntrance} = await import("../../js/admin/motion.js");
  for (const reduced of [true,false]) {
    const {node,frames} = fixture(t,reduced);
    countUp(node,reduced ? "9" : null);
    assert.equal(frames.size,0);
    const progress = node.nextElementSibling;
    let calls = 0;
    progress.animate = () => calls++;
    chartEntrance(node.parentNode);
    assert.equal(calls,reduced ? 0 : 1);
    assert.equal(progress.value,37);
  }
});
