# Ghép Vercel Preview với Render Preview theo Pull Request

## Phạm vi và trạng thái

Bản chuẩn bị, chưa nghiệm thu triển khai thật. Không thay vercel.json, package.json, backend, SQL, cấu hình Production hoặc tên miền. Workflow chỉ được kích hoạt sau khi nội dung đã được trưởng nhóm review và merge lên default branch, thêm cấu hình bên dưới và bật cờ. Không tự merge.

Dịch vụ chính vẫn là giao diện Vercel + backend memoria-lab.onrender.com + Azure SQL. Workflow không deploy --prod, không promote/alias tên miền, không chạy migration/seed. Không có token nào trong repository.

## Trước khi bật

1. Tạo database SQL Server thử RIÊNG, áp dụng cấu trúc/dữ liệu demo tương thích bằng quy trình SQL đã có. Việc này do Huy thực hiện, automation không chạy SQL.
2. Cấu hình Render Preview dùng database thử, tài khoản thử và tài nguyên thử. Render mặc định sao chép biến môi trường dịch vụ chính: nếu chưa đổi, chưa thêm nhãn/tựa đề yêu cầu preview và chưa bật cờ ghép. Cờ PREVIEW_DATABASE_ISOLATED chỉ là xác nhận của quản trị viên, không tự cách ly hoặc tự kiểm tra tên database.
3. Không cấp SMTP/payment/storage Production cho code thử. Preview có quyền đọc/ghi database thử, không dùng dữ liệu khách thật. PR có script SQL vẫn cần Huy áp dụng riêng trên database thử trước khi nghiệm thu.
4. Tạo một project Vercel RIÊNG cho preview tự động, không gắn domain Production, không thêm SQL/password/email/payment secrets. Để Preview build ứng dụng từ repository hiện tại. Không thay project memoria-lab đang chạy. Chi phí/hạn mức build của project/dịch vụ thử vẫn áp dụng.
5. Tạo Environment GitHub tên preview-automation; không có quy tắc yêu cầu phê duyệt mỗi lượt nếu muốn chạy tự động. Mọi credential chỉ dùng cho automation tin cậy, không được sao chép vào code PR.

## Cấu hình một lần trên GitHub

Repository Settings → Secrets and variables → Actions (hoặc Environment preview-automation).

| Loại | Tên | Giá trị |
| --- | --- | --- |
| Environment secret | VERCEL_PREVIEW_TOKEN | Token Vercel của chủ dự án có quyền deploy project thử, thời hạn ngắn phù hợp; không gửi chat/commit |
| Repository variable | VERCEL_PREVIEW_ORG_ID | Team/account ID của project thử |
| Repository variable | VERCEL_PREVIEW_PROJECT_ID | ID project Vercel RIÊNG chỉ phục vụ preview |
| Repository variable | RENDER_APP_SLUG | Slug GitHub App thực tế tạo deployment và deployment_status cho Render; kiểm tra metadata sự kiện trước, không đoán |
| Repository variable | PREVIEW_DATABASE_ISOLATED | true chỉ sau khi xác nhận Render Preview không truy cập MemoriaLab_Dev của backend chính |
| Repository variable | PAIRED_PREVIEWS_ENABLED | Để trống/false khi chuẩn bị; đặt true cuối cùng sau các bước trên |

Token là credential mới: Huy tự tạo/lưu qua giao diện dịch vụ. Workflow cần GitHub contents:read, pull-requests:read, statuses:write; không cần contents:write hoặc quyền merge. Không tắt bảo vệ branch để bật automation.

## Cơ chế

- Giữ Render Pull Request Previews = Manual.
- Thành viên thêm [render preview] vào tiêu đề hoặc nhãn render-preview trên PR cùng repository hướng tới main.
- Render tạo backend riêng; GitHub gửi deployment_status thành công. Workflow kiểm tra cả deployment và status đều từ App Render được cấu hình, URL https onrender.com khác backend chính, PR còn mở và đúng head SHA/nhánh.
- Workflow chạy script TIN CẬY từ default branch. Code PR chỉ được tải về để đưa sang Vercel, không npm install/test/build/start trên runner đang có credential. CLI chính thức được ghim phiên bản và cài trước bước có credential.
- Chỉ tạo Vercel target preview, không gán domain/alias. Routing trong bản tải lên trỏ /api/* tới đúng Render Preview. vercel.json trên GitHub và Production không bị sửa.
- Thành công mới công bố check preview/paired-vercel-render trên SHA của PR. Bấm Details của check đó để mở giao diện Vercel Preview đã ghép. Link Vercel bot thông thường của project chính vẫn có thể trỏ backend main: không dùng link đó để kết luận thay đổi backend đã đạt.
- Khi push commit mới: cần Render báo deployment_status thành công cho SHA mới rồi mới có link ghép tương ứng. Không công bố SHA cũ là bản mới. PR đã đóng hoặc thuộc fork bị từ chối.

## Kiểm thử nghiệm thu một lần

1. Chạy local: node --test scripts/preview/pairing.test.mjs; node --check scripts/preview/run.mjs. Test unit không chứng minh đã deploy thành công.
2. Sau khi cấu hình và merge, mở PR nhỏ không đổi dữ liệu; thêm nhãn render-preview. Xác nhận deployment Render thực tế có creator, SHA và URL đúng định dạng workflow xử lý. Nếu integration không phát deployment_status như kỳ vọng, dừng để điều chỉnh; không tự đoán URL backend.
3. Đợi check preview/paired-vercel-render thành công; mở Details. Kiểm tra /api/ready qua Vercel Preview báo database connected. Kiểm tra Network/UI và phiên/cookie với tài khoản thử khi auth đã triển khai.
4. Dùng thay đổi marker vô hại trên backend thử để chứng minh link này gọi đúng code nhánh; không chỉ dựa /api/ready vì backend chính cũng trả connected. Kiểm tra commit và backend origin trong Actions Summary.
5. Push commit mới, kiểm tra SHA/link mới. Đóng PR; Render dọn backend theo cơ chế của Render. Vercel giữ lịch sử preview theo retention của dịch vụ, workflow không tự xóa deployment để tránh xóa nhầm.
6. So sánh website chính thức trước/sau: URL/commit Production không đổi; không có SQL được chạy. Kết quả này cần người vận hành xác nhận thực tế.

## Tắt hoặc xử lý lỗi

Đặt PAIRED_PREVIEWS_ENABLED=false để ngừng ghép lượt mới. Workflow không quay về backend main khi thiếu/sai đầu vào, không in lỗi CLI gốc có thể chứa token và không tự sửa firewall. Nếu PR cập nhật trong lúc build, deployment cũ có thể đã được tạo nhưng không được công bố là bản hiện tại. Không nâng gói hoặc thêm phương thức thanh toán tự động.

Tạo project thử, database thử, cấu hình credential và nghiệm thu live CHƯA được thực hiện bởi bản chuẩn bị này. Không thể đảm bảo không ảnh hưởng dữ liệu nếu tự dùng chung database/secret rồi bật preview. Các dịch vụ đang dùng chung hạn mức workspace, cần theo dõi build/giờ chạy/băng thông.

Nguồn: https://render.com/docs/service-previews ; https://vercel.com/docs/cli/deploy ; https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#deployment_status
