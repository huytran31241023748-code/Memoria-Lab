// Kiểm tra kỳ so sánh, tính phần trăm và xuất CSV an toàn, giữ chính xác số tiền nguyên VND.
const {test} = require("node:test");
const assert = require("node:assert/strict");

test("inclusive Vietnam calendar periods cross leap days and years",async()=>{
  const {period,preceding}=await import("../../js/admin/dashboard-report.js");
  assert.deepEqual(period("lastMonth","2024-03-01"),["2024-02-01","2024-02-29"]);
  assert.deepEqual(period("yesterday","2027-01-01"),["2026-12-31","2026-12-31"]);
  assert.deepEqual(preceding("2024-03-01","2024-03-02"),["2024-02-28","2024-02-29"]);
});
test("comparison distinguishes missing values, zero baseline and a real decrease",async()=>{
  const {changeLabel}=await import("../../js/admin/dashboard-report.js");
  assert.match(changeLabel(10,0),/Thiếu/);assert.match(changeLabel(null,10),/Thiếu/);
  assert.equal(changeLabel("1","2"),"↓ 50%");
});
test("report quotes delimiters, neutralizes spreadsheet formulas and preserves integer VND",async()=>{
  const {csvReport}=await import("../../js/admin/dashboard-report.js");
  const data={filter:{from:"2026-12-01",to:"2026-12-01"},daily:[],orderStatuses:[],
    productSales:[{productName:'  =SUM("x",1)',quantity:2,valueVnd:"9007199254740993"}]};
  const csv=csvReport(data,{});
  assert.equal(csv.charCodeAt(0),0xfeff);assert.ok(csv.includes("'  =SUM("));
  assert.ok(csv.includes('""x""'));assert.ok(csv.includes('"9007199254740993"'));
});

test("unanswered review metric distinguishes zero from absent data",async()=>{
 const {reportCards}=await import("../../js/admin/dashboard-report.js");
 const base={reviewRatings:[]};
 assert.ok(!reportCards(base).includes("data-unanswered-reviews"));
 assert.match(reportCards({...base,unansweredReviews:0}),/0 đánh giá chưa phản hồi/);
 assert.match(reportCards({...base,unansweredReviews:2}),/2 đánh giá chưa phản hồi/);
});
