/* =====================================================================================
   004-shipping-rates-draft-seed.sql — NẠP DỮ LIỆU: biểu phí theo vùng, trạng thái DRAFT (Vũ Huy)
   -------------------------------------------------------------------------------------
   Loại script : Nạp dữ liệu. Không thay đổi cấu trúc.
   Số thứ tự   : TẠM, Huy thống nhất khi gộp. Chạy SAU 002-shipping-zones-seed.sql.
   Nguồn       : hợp đồng dữ liệu GĐ2: Z1 20.000đ, Z2 30.000đ, Z3 40.000đ; miễn phí khi tiền
                 hàng sau voucher >= 300.000đ; không phụ phí.

   *** CHƯA CHẠY ĐƯỢC: CÒN CHỜ HUY ***
   - @effective_from: ngày bắt đầu hiệu lực do Huy xác nhận (UTC). Đang NULL -> script dừng.
   - @rate_version: tên phiên bản do Huy xác nhận (đề xuất 'v1' vì đây là bản đầu tiên trong DB).
   Script LUÔN ghi approval_status = 'draft', approved_by/approved_at = NULL.
   KHÔNG tự đặt 'approved'. Khi Huy phê duyệt thực tế, Huy cập nhật bằng tài khoản quản trị
   (approval_status = 'approved', approved_by = <user_id của Huy>, approved_at = <thời điểm thật>).
   Lưu ý code hiện tại: báo phí ưu tiên bản approved, chưa có thì dùng bản draft (chính sách chờ
   Huy duyệt) và trả kèm rate_approval_status để giao diện/Admin biết phí chưa được phê duyệt.

   Chạy lại    : AN TOÀN. (zone, version) đã có với cùng phí/ngưỡng -> bỏ qua. Đã có nhưng khác
                 giá trị, hoặc chồng thời gian hiệu lực với phiên bản khác chưa retired -> THROW,
                 rollback, không ghi đè.
   ===================================================================================== */
SET XACT_ABORT ON;
SET NOCOUNT ON;

DECLARE @effective_from DATETIME2(3) = NULL;      -- HUY ĐIỀN, ví dụ '2026-12-10T00:00:00' (UTC)
DECLARE @rate_version   VARCHAR(20)  = 'v1';      -- HUY XÁC NHẬN
DECLARE @updated_by     INT          = NULL;      -- tùy chọn: users.user_id của người nạp (Huy)

IF OBJECT_ID(N'dbo.shipping_rates', N'U') IS NULL
  THROW 51400, N'Dừng: chưa có bảng shipping_rates. Chạy 001-shipping-payments-schema.sql trước.', 1;
IF (SELECT COUNT(*) FROM dbo.shipping_zones WHERE zone_code IN ('Z1', 'Z2', 'Z3')) <> 3
  THROW 51401, N'Dừng: chưa đủ vùng Z1/Z2/Z3. Chạy 002-shipping-zones-seed.sql trước.', 1;
IF @effective_from IS NULL
  THROW 51402, N'Dừng: chưa có ngày hiệu lực biểu phí. Huy xác nhận và điền @effective_from (UTC).', 1;
IF @rate_version IS NULL OR LTRIM(RTRIM(@rate_version)) = ''
  THROW 51403, N'Dừng: chưa có tên phiên bản biểu phí (@rate_version).', 1;
IF @updated_by IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.users WHERE user_id = @updated_by)
  THROW 51404, N'Dừng: @updated_by không có trong users.', 1;

DECLARE @rates TABLE (zone_code VARCHAR(10) PRIMARY KEY, fee DECIMAL(19,0), free_threshold DECIMAL(19,0));
INSERT INTO @rates VALUES ('Z1', 20000, 300000), ('Z2', 30000, 300000), ('Z3', 40000, 300000);

BEGIN TRANSACTION;

IF EXISTS (
  SELECT 1 FROM dbo.shipping_rates s WITH (UPDLOCK, HOLDLOCK) JOIN @rates r ON r.zone_code = s.zone_code
  WHERE s.rate_version = @rate_version
    AND (s.fee <> r.fee OR ISNULL(s.free_threshold, -1) <> r.free_threshold OR s.surcharge IS NOT NULL))
  THROW 51405, N'Dừng: phiên bản biểu phí đã có nhưng khác giá trị. Không ghi đè; tạo phiên bản mới nếu cần.', 1;

-- Không chồng thời gian hiệu lực với phiên bản khác (chưa retired) của cùng vùng.
IF EXISTS (
  SELECT 1 FROM dbo.shipping_rates s JOIN @rates r ON r.zone_code = s.zone_code
  WHERE s.rate_version <> @rate_version AND s.approval_status <> 'retired'
    AND (s.effective_to IS NULL OR s.effective_to > @effective_from))
  THROW 51406, N'Dừng: chồng thời gian hiệu lực với phiên bản khác của cùng vùng. Huy đóng (effective_to) hoặc retired bản cũ trước.', 1;

INSERT INTO dbo.shipping_rates (zone_code, rate_version, fee, surcharge, free_threshold, approval_status,
                                effective_from, effective_to, approved_by, approved_at, updated_by)
SELECT r.zone_code, @rate_version, r.fee, NULL, r.free_threshold, 'draft',
       @effective_from, NULL, NULL, NULL, @updated_by
FROM @rates r
WHERE NOT EXISTS (SELECT 1 FROM dbo.shipping_rates s WHERE s.zone_code = r.zone_code AND s.rate_version = @rate_version);

COMMIT TRANSACTION;

/* Xác minh (chỉ đọc). Mong đợi: 3 dòng draft, phí 20000/30000/40000, ngưỡng 300000, không phụ phí. */
SELECT zone_code, rate_version, fee, surcharge, free_threshold, approval_status, effective_from, effective_to, approved_by, approved_at
FROM dbo.shipping_rates WHERE rate_version = @rate_version ORDER BY zone_code;
