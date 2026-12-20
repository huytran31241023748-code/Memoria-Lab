const { test } = require('node:test');
const assert = require('node:assert/strict');
const validator = require('../src/validators/reviews/moderation.validator');

// Thử dữ liệu phản hồi trước khi chuyển xuống lớp lưu trữ.
test('phản hồi đánh giá kiểm tra mã và nội dung trước khi lưu', () => {
  assert.deepEqual(validator.replyToReview({ params: { reviewId: '4' }, body: { reply: '  Cảm ơn bạn  ' } }), { reviewId: 4, reply: 'Cảm ơn bạn' });
  assert.throws(() => validator.replyToReview({ params: { reviewId: '4' }, body: { reply: '  ' } }));
  assert.throws(() => validator.replyToReview({ params: { reviewId: 'abc' }, body: { reply: 'ok' } }));
  assert.throws(() => validator.replyToReview({ params: { reviewId: '4' }, body: { reply: 'x'.repeat(1001) } }));
});

// Gọi trực tiếp đường dẫn phản hồi để kiểm tra quyền độc lập với giao diện.
test('route phản hồi từ chối người chưa đăng nhập và Customer', async t => {
  const express = require('express'); const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { if (req.get('x-test-role')) req.user = {id: 1, role: req.get('x-test-role')}; next(); });
  app.use('/api/admin', require('../src/routes/admin.routes'));
  app.use((err, _req, res, _next) => res.status(err.status || 500).json({error: err.code}));
  const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/admin/reviews/4/reply`;
  const options = {method:'PUT', headers:{'content-type':'application/json'}, body:JSON.stringify({reply:'Cảm ơn'})};
  assert.equal((await fetch(url, options)).status, 401);
  assert.equal((await fetch(url, {...options, headers:{...options.headers, 'x-test-role':'customer'}})).status, 403);
});
