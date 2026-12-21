# Đề xuất sản phẩm — Hướng dẫn cài đặt và chạy

Bộ tài liệu: [README](README.md).

> **Không** chạy fixture hay dữ liệu thử trên `MemoriaLab_Dev` (Azure) hoặc bất kỳ DB dùng chung nào.

## 1. DB local riêng

1. Cài SQL Server Express hoặc Developer. Máy của Huy dùng SQL Server 2022 Express, instance `SQLEXPRESS`, bật TCP (cổng động) và SQL authentication.
2. Tạo DB riêng, ví dụ `MemoriaLab_Reco_Local`, rồi dựng schema theo [Setup Guide](../SETUP_GUIDE.md) (baseline, verify, seed, nhóm migration 1–5, 030).
3. Áp dụng đề xuất:
   - Chạy `backend/database/migrations/031-recommendation-events.sql`.
   - Chạy `031-recommendation-events-verify.sql`: mọi dòng `problem_rows` phải bằng 0.
4. Tạo tài khoản thử: `node --env-file=backend/.env.reco-local backend/scripts/seed-auth.js`.
5. Nạp dữ liệu thử: `031-recommendation-events-fixture.local.sql`. Fixture và bộ kiểm thử SQL dùng database local tên `MemoriaLab_Reco_Local`.

## 2. Cấu hình `backend/.env.reco-local` (Git bỏ qua theo `.env.*`)

```
NODE_ENV=development
PORT=3210
APP_BASE_URL=http://localhost:3210/
SQL_SERVER=127.0.0.1
SQL_PORT=<cổng TCP của instance>
SQL_DATABASE=MemoriaLab_Reco_Local
SQL_USER=<login ứng dụng, quyền db_datareader + db_datawriter>
SQL_PASSWORD=<tự đặt>
SQL_ENCRYPT=false
SQL_TRUST_SERVER_CERTIFICATE=true
SESSION_SECRET=<chuỗi ngẫu nhiên>
```

Không commit file này và không chia sẻ mật khẩu.

## 3. Chạy

```powershell
cd backend
node --env-file=.env.reco-local src/server.js
```

Mở `http://localhost:3210/`. Gợi ý thử theo các bước:

1. Mở trang chủ với tư cách khách mới → "Khám phá những món quà dành cho bạn".
2. Vào Sản phẩm, tìm "quà sinh nhật"; mở chi tiết một sản phẩm.
3. Quay lại trang chủ → "Dựa trên những gì bạn quan tâm", mỗi thẻ có lý do.

## 4. Kiểm thử

```powershell
node --test backend/tests/recommendation-scoring.test.js backend/tests/recommendation-service.test.js backend/tests/recommendation-frontend.test.js
```

```powershell
npm --workspace backend run test:reco-sql
```

Bộ SQL tự bỏ qua nếu `.env.reco-local` không trỏ tới `127.0.0.1/MemoriaLab_Reco_Local`, và tự dọn dữ liệu do nó tạo.

```powershell
npm test
```

```powershell
npm run check
```

## 5. Áp dụng lên DB chung (việc của người có quyền DDL)

`MemoriaLab_Dev` đã có `031` và đã qua kiểm tra cấu trúc. Tra [sổ migration](../../backend/database/migrations/README.md#xác-minh-gợi-ý-và-xác-thực-trên-azure-sql) trước khi xử lý Azure. Các bước dưới đây dành cho môi trường chưa áp dụng.

1. Sao lưu hoặc ghi lại trạng thái, chạy migration `031` rồi chạy script verify trên đúng database đích.
2. Tài khoản ứng dụng cần SELECT/INSERT trên `recommendation_events` (đã có nếu là `db_datareader`/`db_datawriter`).
3. Chưa áp dụng thì API trả 503, trang chủ tự chuyển sang danh mục dự phòng; không có trang nào bị lỗi.
4. Hoàn tác bằng `031-recommendation-events-rollback.sql`. Script từ chối nếu còn dữ liệu, trừ khi đặt `@confirm_delete_events = 1`.

## 6. Dọn dữ liệu cũ (chưa tự động)

```sql
DELETE FROM dbo.recommendation_events WHERE created_at < DATEADD(DAY, -180, SYSUTCDATETIME());
```
