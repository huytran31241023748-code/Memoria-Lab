const {test} = require('node:test');
const assert = require('node:assert/strict');
const validator = require('../src/validators/reviews/submission.validator');
const model = require('../src/models/reviews/review.model');
const db = require('../src/models/payments/db-session.model');
const imageController = require('../src/controllers/reviews/image.controller');
const storage = require('../src/services/uploads/r2-storage.service');

// Kiểm tra giới hạn số ảnh và loại danh sách có mã tệp trùng.
test('review chỉ nhận tối đa ba file ID khác nhau', () => {
  const command={user:{id:3},params:{productId:'2'},body:{order_item_id:4,rating:5,comment:'Đẹp',file_ids:[8,9]}};
  assert.deepEqual(validator.submitReview(command).fileIds,[8,9]);
  for (const file_ids of [[1,1],[1,2,3,4],[0],['bad']]) {
    assert.throws(()=>validator.submitReview({...command,body:{...command.body,file_ids}}), e=>e.status===400);
  }
});

// So sánh quyền đọc ảnh bị ẩn giữa khách truy cập và chủ ảnh.
test('ảnh bị ẩn không công khai; chủ ảnh vẫn đọc qua endpoint riêng', async () => {
  const oldPublic=model.findPublicReviewImage, oldOwn=model.findOwnReviewImage, oldRead=storage.readObject;
  try {
    model.findPublicReviewImage=async()=>null;
    model.findOwnReviewImage=async({userId})=>userId===3?{storage_key:'private',mime_type:'image/png'}:null;
    storage.readObject=async()=>Buffer.from('test');
    const response={set(){return this;},type(){return this;},send(value){this.body=value;return this;}};
    await assert.rejects(imageController.publicReviewImage({params:{fileId:'5'}},response), e=>e.status===404);
    await assert.rejects(imageController.ownReviewImage({params:{fileId:'5'},user:{id:4}},response), e=>e.status===404);
    await imageController.ownReviewImage({params:{fileId:'5'},user:{id:3}},response);
    assert.equal(response.body.toString(),'test');
  } finally {model.findPublicReviewImage=oldPublic;model.findOwnReviewImage=oldOwn;storage.readObject=oldRead;}
});

// Kiểm tra quyền xem ảnh phục vụ kiểm duyệt qua đường dẫn quản trị.
test('Admin đọc ảnh đánh giá bị ẩn qua luồng riêng, không qua API công khai', async () => {
  const old=model.findAdminReviewImage, oldRead=storage.readObject;
  try {
    model.findAdminReviewImage=async()=>({storage_key:'private',mime_type:'image/jpeg'});
    storage.readObject=async()=>Buffer.from('image');
    const res={set(){return this;},type(){return this;},send(data){this.body=data;return this;}};
    await imageController.adminReviewImage({params:{fileId:'7'}},res);
    assert.equal(res.body.toString(),'image');
  } finally {model.findAdminReviewImage=old;storage.readObject=oldRead;}
});

test('chỉ đọc ảnh gắn review công khai, còn sẵn sàng và thuộc đúng người đánh giá', async () => {
  const old=db.createRequest; let query;
  db.createRequest=async()=>({input(){return this;},async query(text){query=text;return {recordset:[]};}});
  try {
    await model.findPublicReviewImage({fileId:5});
    assert.match(query,/r\.status\s*=\s*'visible'/i);
    assert.match(query,/f\.user_id\s*=\s*r\.user_id/i);
    assert.match(query,/f\.status\s*=\s*'ready'/i);
    assert.match(query,/f\.deleted_at\s+IS\s+NULL/i);
  } finally {db.createRequest=old;}
});

// Xác minh điều kiện gắn tệp vào đánh giá trước khi lưu liên kết.
test('gắn ảnh kiểm tra chủ, trạng thái và loại file trong cùng transaction', async () => {
  const oldCreate=db.createRequest, oldTx=db.runInTransaction;
  const queries=[]; const tx={};
  db.runInTransaction=async (_ignored, fn)=>fn(tx);
  db.createRequest=async transaction=>({input(){return this;},async query(sql){
    queries.push({sql,transaction});
    if (/SELECT TOP \(1\) oi\.order_item_id/.test(sql)) return {recordset:[{order_item_id:4}]};
    if (/SELECT TOP \(1\) review_id/.test(sql)) return {recordset:[]};
    if (/INSERT INTO dbo.reviews/.test(sql)) return {recordset:[{review_id:12}]};
    if (/INSERT INTO dbo.review_images/.test(sql)) return {rowsAffected:[0]};
    throw new Error('unexpected query');
  }});
  try {
    await assert.rejects(model.saveReview({userId:3,productId:2,orderItemId:4,rating:5,comment:'Đẹp',fileIds:[99]}),e=>e.code==='REVIEW_FILE_INVALID');
    const attach=queries.find(q=>/INSERT INTO dbo.review_images/.test(q.sql));
    assert.equal(attach.transaction,tx);
    assert.match(attach.sql,/user_id = @userId/);
    assert.match(attach.sql,/status = 'ready'/);
    assert.match(attach.sql,/mime_type IN \('image\/jpeg', 'image\/png'\)/);
  } finally {db.createRequest=oldCreate;db.runInTransaction=oldTx;}
});
