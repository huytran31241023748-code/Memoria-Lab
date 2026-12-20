# Ổn định kiểm thử Dashboard theo ngày — commit d46c443

Hồ sơ được bổ sung khi rà cuối ngày 18/12/2026 từ mã, log và kết quả thực tế của phiên làm việc. Không sửa lại lịch sử commit.

## Nguyên nhân và thay đổi

- Fixture có doanh thu ngày 10/12/2026. Helper API giả tạo danh sách ngày theo `from`/`to` nhận từ Dashboard; ngoài khoảng này, doanh thu ngày được trả 0.
- Dashboard mặc định chọn 7 ngày theo lịch Việt Nam. Với đồng hồ 18/12, khoảng chọn là 12–18/12 nên không có điểm doanh thu ngày 10/12; renderer trả trạng thái rỗng đúng. Assertion đường biểu đồ tại dòng 160 cũ vì vậy phụ thuộc ngày chạy.
- Chỉ sửa `backend/tests/admin-dashboard-frontend.test.js`: cố định Date tại `2026-12-11T05:00:00Z` cho helper mặc định; mỗi ca có thể truyền mốc riêng, `t.mock` tự khôi phục sau ca. Không giả lập setTimeout/setImmediate.
- Giữ assertion biểu đồ; thêm 5 mốc kiểm tra 7 ngày Việt Nam ở biên UTC 17:00, ngày CI 18/12, giao năm và năm nhuận. Thêm ca lọc từ có doanh thu sang khoảng rỗng: bỏ đường cũ, hiện số 0 và đúng nhãn khoảng ngày.
- Không đổi `js/admin/dashboard.js`, giao diện, API, SQL hoặc quy tắc chọn 7 ngày thật.

## Kết quả thực tế trên Node.js 24.24.0

| Kiểm tra | Kết quả |
| --- | --- |
| Trước sửa, Date = 11/12/2026 | 15/15 đạt |
| Trước sửa, Date = 18/12/2026 | 14/15 đạt; lỗi đúng assertion `.admin-dashboard-line` tại dòng 160 |
| Sau sửa, riêng file Dashboard | 21/21 đạt |
| Chạy riêng file với TZ=UTC, America/Los_Angeles, Asia/Tokyo | Mỗi múi giờ 21/21 đạt, không skip |
| `npm test` ở lượt sửa | 1010 ca: 1007 đạt, 0 lỗi, 3 bỏ qua vì cần SQL local thật |
| `npm run check`, `npm run build`, `git diff --check` | Đạt ở lượt sửa; build 403 file công khai |

Log trước/sau còn ở thư mục tạm `D:/Temp/memoria-dashboard-before-11.log`, `memoria-dashboard-before-18.log`, `memoria-dashboard-stable-full-test.log`; đây là bằng chứng local, không phải dữ liệu QA đưa lên repo. Kết quả kiểm tra lại hiện tại được ghi riêng tại [rà cuối nhánh](admin-improvements-final-review.md).

Codex hỗ trợ xác minh nguyên nhân, sửa helper test và bổ sung hồi quy. Không xóa assertion, không skip để che lỗi, không ghi SQL/Azure. Các báo cáo Đánh giá/Liên hệ trước đó ghi lỗi Dashboard là đúng tại thời điểm của chúng; commit d46c443 xử lý lỗi ở mốc sau.
