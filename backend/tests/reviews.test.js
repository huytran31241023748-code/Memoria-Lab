const { test } = require("node:test");
const assert = require("node:assert/strict");

const readValidator = require("../src/validators/reviews/read.validator");
const submitValidator = require("../src/validators/reviews/submission.validator");
const moderationValidator = require("../src/validators/reviews/moderation.validator");
const reviewModel = require("../src/models/reviews/review.model");
const db = require("../src/models/payments/db-session.model");
const readService = require("../src/services/reviews/read.service");
const submitService = require("../src/services/reviews/submission.service");
const moderationService = require("../src/services/reviews/moderation.service");

// Kiểm tra giá trị mặc định và giới hạn phân trang khi đọc đánh giá.
test("review list validator applies safe defaults and bounds", () => {
  assert.deepEqual(readValidator.listReviews({ params: { productId: "8" } }), {
    productId: 8, page: 1, limit: 10, offset: 0,
  });
  assert.deepEqual(readValidator.listReviews({
    params: { productId: 3 }, query: { page: "3", limit: "20" },
  }), { productId: 3, page: 3, limit: 20, offset: 40 });
  assert.throws(() => readValidator.listReviews({ params: { productId: "0" } }), e => e.code === "REVIEW_PRODUCT_INVALID");
  assert.throws(() => readValidator.listReviews({ params: { productId: 1 }, query: { page: "-1" } }), e => e.code === "REVIEW_PAGE_INVALID");
  assert.throws(() => readValidator.listReviews({ params: { productId: 1 }, query: { limit: 51 } }), e => e.code === "REVIEW_LIMIT_INVALID");
});

// Thử dữ liệu bắt buộc và trường hợp khách chỉ chấm sao.
test("review submission validator requires authenticated owner, completed order item id, rating and comment", () => {
  const input = submitValidator.submitReview({
    user: { id: 9 }, params: { productId: "5" },
    body: { order_item_id: "120", rating: "5", comment: "  Rất đẹp!  " },
  });
  assert.deepEqual(input, {
    userId: 9, productId: 5, orderItemId: 120, rating: 5, comment: "Rất đẹp!",
  });
  assert.throws(() => submitValidator.submitReview({
    user: { id: 9 }, params: { productId: 5 }, body: { order_item_id: 1, rating: 6, comment: "ok" },
  }), e => e.code === "REVIEW_RATING_INVALID");
  assert.throws(() => submitValidator.submitReview({
    user: { id: 9 }, params: { productId: 5 }, body: { order_item_id: 1, rating: 5, comment: "a".repeat(2001) },
  }), e => e.code === "REVIEW_COMMENT_INVALID");
  assert.throws(() => submitValidator.submitReview({
    params: { productId: 5 }, body: { order_item_id: 1, rating: 5, comment: "ok" },
  }), e => e.code === "AUTH_REQUIRED");
});

test('review có thể chỉ gửi sao, nhận xét để trống hoặc không gửi', () => {
  const base={user:{id:9},params:{productId:5},body:{order_item_id:1,rating:5}};
  assert.equal(submitValidator.submitReview(base).comment,'');
  assert.equal(submitValidator.submitReview({...base,body:{...base.body,comment:'  '}}).comment,'');
  assert.throws(()=>submitValidator.submitReview({...base,body:{...base.body,comment:12}}), e=>e.code==='REVIEW_COMMENT_INVALID');
});

// Giới hạn các trạng thái mà quản trị viên được phép đặt.
test("review moderation accepts only visible/hidden and positive review ids", () => {
  assert.deepEqual(moderationValidator.moderateReview({
    params: { reviewId: "22" }, body: { status: "hidden" },
  }), { reviewId: 22, status: "hidden" });
  assert.throws(() => moderationValidator.moderateReview({
    params: { reviewId: 0 }, body: { status: "visible" },
  }), e => e.code === "REVIEW_ID_INVALID");
  assert.throws(() => moderationValidator.moderateReview({
    params: { reviewId: 22 }, body: { status: "deleted" },
  }), e => e.code === "REVIEW_STATUS_INVALID");
  assert.deepEqual(moderationValidator.listAdminReviews({}), {
    productId: null, status: null, page: 1, limit: 20, offset: 0,
  });
  assert.deepEqual(moderationValidator.listAdminReviews({
    query: { product_id: "5", status: "hidden", page: "2", limit: "10" },
  }), { productId: 5, status: "hidden", page: 2, limit: 10, offset: 10 });
  assert.throws(() => moderationValidator.listAdminReviews({
    query: { status: "removed" },
  }), e => e.code === "REVIEW_STATUS_INVALID");
});

// Kiểm tra truy vấn công khai chỉ lấy đánh giá đang hiển thị.
test("review model lists only visible reviews with parameterized pagination and summary", async () => {
  const original = db.createRequest;
  const calls = [];
  db.createRequest = async () => ({
    inputs: {},
    input(name, type, value) { this.inputs[name] = value; return this; },
    async query(statement) {
      calls.push({ statement, inputs: this.inputs });
      return { recordsets: [
        [{ review_count: 2, average_rating: 4.5 }],
        [{ review_id: 7, rating: 5, display_name: "Khách A" }],
      ] };
    },
  });
  try {
    const result = await reviewModel.findReviews({ productId: 5, offset: 10, limit: 10 });
    assert.equal(result.summary.average_rating, 4.5);
    assert.equal(result.reviews[0].review_id, 7);
    assert.match(calls[0].statement, /status = 'visible'/);
    assert.match(calls[0].statement, /OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY/);
    assert.deepEqual(calls[0].inputs, { productId: 5, offset: 10, limit: 10 });
  } finally {
    db.createRequest = original;
  }
});

// Kiểm tra quyền mua hàng và điều kiện ghi đánh giá theo từng dòng đơn.
test("review model allows submission only for matching customer's completed order item and prevents duplicate", async () => {
  const originalCreate = db.createRequest;
  const originalTransaction = db.runInTransaction;
  let scenario = "success";
  let queryCount = 0;
  db.runInTransaction = async (transaction, work) => work(transaction || {});
  db.createRequest = async () => ({
    input() { return this; },
    async query(statement) {
      queryCount += 1;
      if (statement.includes("FROM dbo.order_items")) {
        return { recordset: scenario === "not-purchased" ? [] : [{ order_item_id: 120 }] };
      }
      if (statement.includes("FROM dbo.reviews WITH")) {
        return { recordset: scenario === "duplicate" ? [{ review_id: 3 }] : [] };
      }
      if (statement.includes("INSERT INTO dbo.reviews")) {
        return { recordset: [{
          review_id: 8, product_id: 5, order_item_id: 120, rating: 5,
          comment: "Đẹp", status: "visible",
        }] };
      }
      throw new Error("Unexpected SQL: " + statement);
    },
  });
  try {
    const data = { userId: 9, productId: 5, orderItemId: 120, rating: 5, comment: "Đẹp" };
    const saved = await reviewModel.saveReview(data);
    assert.equal(saved.review_id, 8);
    assert.equal(saved.status, "visible");
    scenario = "not-purchased";
    await assert.rejects(reviewModel.saveReview(data), e => e.code === "REVIEW_PURCHASE_REQUIRED");
    scenario = "duplicate";
    await assert.rejects(reviewModel.saveReview(data), e => e.code === "REVIEW_ALREADY_EXISTS");
  } finally {
    db.createRequest = originalCreate;
    db.runInTransaction = originalTransaction;
  }
});


// Đối chiếu dữ liệu dành riêng cho màn hình quản trị.
test("review model lists admin-only customer/order/status details with bound filters", async () => {
  const original = db.createRequest;
  let captured;
  db.createRequest = async () => ({
    inputs: {},
    input(name, type, value) { this.inputs[name] = value; return this; },
    async query(statement) {
      captured = { statement, inputs: this.inputs };
      return { recordsets: [
        [{ total: 1 }],
        [{ review_id: 12, product_name: "Thiệp", display_name: "Khách", order_item_id: 200, status: "hidden" }],
      ] };
    },
  });
  try {
    const result = await reviewModel.findAdminReviews({
      productId: 5, status: "hidden", offset: 0, limit: 20,
    });
    assert.equal(result.total, 1);
    assert.equal(result.reviews[0].order_item_id, 200);
    assert.match(captured.statement, /INNER JOIN dbo.users/);
    assert.match(captured.statement, /INNER JOIN dbo.products/);
    assert.deepEqual(captured.inputs, { productId: 5, status: "hidden", offset: 0, limit: 20 });
  } finally {
    db.createRequest = original;
  }
});

// Kiểm tra thao tác thay đổi trạng thái hiển thị của đánh giá.
test("review model updates visibility through a parameterized status update", async () => {
  const original = db.createRequest;
  let captured;
  db.createRequest = async () => ({
    input(name, type, value) { (captured ||= {}).inputs ||= {}; captured.inputs[name] = value; return this; },
    async query(statement) {
      captured.statement = statement;
      return { recordset: [{ review_id: 22, status: "hidden" }] };
    },
  });
  try {
    const result = await reviewModel.updateReviewStatus({ reviewId: 22, status: "hidden" });
    assert.equal(result.review_id, 22);
    assert.equal(captured.inputs.reviewId, 22);
    assert.equal(captured.inputs.status, "hidden");
    assert.match(captured.statement, /UPDATE dbo\.reviews/);
  } finally {
    db.createRequest = original;
  }
});

// Đối chiếu kết quả truy vấn và lỗi gửi trùng với phản hồi của lớp nghiệp vụ.
test("review services map list, duplicate submission and missing moderation target", async () => {
  const originalFind = reviewModel.findReviews;
  const originalAdminFind = reviewModel.findAdminReviews;
  const originalSave = reviewModel.saveReview;
  const originalUpdate = reviewModel.updateReviewStatus;
  try {
    reviewModel.findReviews = async () => ({
      summary: { review_count: 2, average_rating: "4.50" },
      reviews: [{ review_id: 1 }],
    });
    const listed = await readService.listReviews({ params: { productId: 5 } });
    assert.equal(listed.average_rating, 4.5);
    assert.equal(listed.total, 2);
    assert.equal(listed.reviews.length, 1);

    reviewModel.saveReview = async () => { const error = new Error("duplicate"); error.number = 2627; throw error; };
    await assert.rejects(submitService.submitReview({
      user: { id: 9 }, params: { productId: 5 },
      body: { order_item_id: 120, rating: 4, comment: "Tốt" },
    }), e => e.code === "REVIEW_ALREADY_EXISTS");

    reviewModel.findAdminReviews = async () => ({ total: 1, reviews: [{ review_id: 22 }] });
    const adminList = await moderationService.listAdminReviews({ query: { status: "hidden" } });
    assert.equal(adminList.total, 1);
    assert.equal(adminList.reviews[0].review_id, 22);

    reviewModel.updateReviewStatus = async () => null;
    await assert.rejects(moderationService.moderateReview({
      params: { reviewId: 999 }, body: { status: "hidden" },
    }), e => e.code === "REVIEW_NOT_FOUND");
  } finally {
    reviewModel.findReviews = originalFind;
    reviewModel.findAdminReviews = originalAdminFind;
    reviewModel.saveReview = originalSave;
    reviewModel.updateReviewStatus = originalUpdate;
  }
});
