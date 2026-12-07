const { notImplemented } = require("../../utils/app-error");
// Kim Anh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findReviews(data, transaction) {
  throw notImplemented("truy vấn reviews/review");
}
async function saveReview(data, transaction) {
  throw notImplemented("truy vấn reviews/review");
}
module.exports = { findReviews, saveReview };
