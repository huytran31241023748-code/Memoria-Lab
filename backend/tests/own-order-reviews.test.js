const {test} = require('node:test');
const assert = require('node:assert/strict');
const validator = require('../src/validators/reviews/read.validator');
const model = require('../src/models/reviews/review.model');
const db = require('../src/models/payments/db-session.model');

// Xác định người mua từ phiên và kiểm tra mã đơn trên đường dẫn.
test('đọc đánh giá theo mã đơn và phiên, kiểm tra dữ liệu đầu vào', () => {
  assert.deepEqual(validator.listOwnOrderReviews({user:{id:3},params:{orderId:'42'}}), {userId:3,orderId:42});
  assert.throws(() => validator.listOwnOrderReviews({params:{orderId:'42'}}), e => e.status === 401);
  assert.throws(() => validator.listOwnOrderReviews({user:{id:3},params:{orderId:'bad'}}), e => e.status === 400);
});

// Kiểm tra giới hạn truy vấn để tránh trả đánh giá của người mua khác.
test('truy vấn đánh giá của đúng người mua, gồm cả đánh giá bị ẩn', async () => {
  const old = db.createRequest;
  let sqlText, params;
  db.createRequest = async () => ({values:{},input(k,t,v){this.values[k]=v;return this;},async query(sql){sqlText=sql;params=this.values;return {recordset:[{order_item_id:5,rating:4,comment:'Tốt'}]};}});
  try {
    const result = await model.findOwnOrderReviews({userId:3,orderId:42});
    assert.equal(result[0].rating,4);
    assert.deepEqual(params,{userId:3,orderId:42});
    assert.match(sqlText,/o\.user_id\s*=\s*@userId/i);
    assert.match(sqlText,/r\.user_id\s*=\s*@userId/i);
    assert.doesNotMatch(sqlText,/status\s*=\s*'visible'/i);
  } finally { db.createRequest=old; }
});
