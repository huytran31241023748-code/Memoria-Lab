-- 011 · Vũ Huy · GĐ3 · Phần 3/3 KIỂM TRA: chỉ đọc (SELECT), không ghi dữ liệu. Chạy được trên local; Azure chỉ khi Huy (leader) cho phép.
-- Mỗi khối trả về tên kiểm tra và số dòng lỗi; mong đợi 0 ở cột problem_rows (trừ mục ghi "tham khảo").
-- Phân nhóm (để đọc kết quả, không đổi logic):
--   MỤC LỖI  (cột problem_rows, phải = 0): 1, 2, 4, 5, 6, 7, 10, 11, 11b, 11c, 11d, 14.
--   MỤC THAM KHẢO (cột rows_found/rate_rows, không phải lỗi; tên có "(tham khảo)"): 3, 8, 9, 12, 13.
SET NOCOUNT ON;

-- 1. Bảng cần có.
SELECT N'1. Thiếu bảng thanh toán/vận chuyển' AS check_name, COUNT(*) AS problem_rows
FROM (VALUES (N'dbo.orders'), (N'dbo.payment_attempts'), (N'dbo.payment_events'), (N'dbo.shipments'),
             (N'dbo.shipment_status_history'), (N'dbo.delivery_attempts'), (N'dbo.shipping_zones'),
             (N'dbo.provinces'), (N'dbo.shipping_rates')) t(name)
WHERE OBJECT_ID(t.name, N'U') IS NULL;

-- 2. Biểu phí nghiệp vụ leader xác nhận 11/12: Z1 20.000 / Z2 30.000 / Z3 40.000, miễn phí từ 300.000 (tiền hàng sau giảm).
--    Kiểm tra giá trị, không đổi approval_status (draft → approved chỉ do người có quyền duyệt bằng tài khoản thật).
SELECT N'2. Biểu phí hiện hành lệch Z1/Z2/Z3 = 20.000/30.000/40.000, ngưỡng 300.000' AS check_name, COUNT(*) AS problem_rows
FROM (VALUES ('Z1', 20000), ('Z2', 30000), ('Z3', 40000)) e(zone_code, fee)
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.shipping_rates r
    WHERE r.zone_code = e.zone_code AND r.fee = e.fee AND r.free_threshold = 300000
      AND r.approval_status IN ('draft', 'approved')
      AND r.effective_from <= SYSUTCDATETIME() AND (r.effective_to IS NULL OR r.effective_to > SYSUTCDATETIME()));

-- 3. Tham khảo: trạng thái duyệt biểu phí (approved cần Huy duyệt bằng tài khoản thật; không tự ghi approved_by).
SELECT N'3. (tham khảo) Biểu phí theo trạng thái duyệt' AS check_name, approval_status, COUNT(*) AS rate_rows,
       SUM(CASE WHEN approval_status = 'approved' AND approved_by IS NULL THEN 1 ELSE 0 END) AS approved_without_approver
FROM dbo.shipping_rates GROUP BY approval_status;

-- 4. Mỗi đơn tối đa một lần thử succeeded.
SELECT N'4. Đơn có hơn một lần thử thành công' AS check_name, COUNT(*) AS problem_rows
FROM (SELECT order_id FROM dbo.payment_attempts WHERE status = 'succeeded' GROUP BY order_id HAVING COUNT(*) > 1) x;

-- 5. Đơn VNPay paid phải có đúng lần thử succeeded với số tiền bằng grand_total.
SELECT N'5. Đơn paid không có lần thử thành công khớp tổng tiền' AS check_name, COUNT(*) AS problem_rows
FROM dbo.orders o
WHERE o.payment_method = 'VNPAY' AND o.payment_status = 'paid'
  AND NOT EXISTS (SELECT 1 FROM dbo.payment_attempts a WHERE a.order_id = o.order_id AND a.status = 'succeeded' AND a.amount = o.grand_total);

-- 6. Lần thử succeeded nhưng đơn không ở paid (hoặc hoàn tiền) — cần đối soát.
SELECT N'6. Lần thử thành công nhưng đơn chưa paid' AS check_name, COUNT(*) AS problem_rows
FROM dbo.payment_attempts a JOIN dbo.orders o ON o.order_id = a.order_id
WHERE a.status = 'succeeded' AND o.payment_status NOT IN ('paid', 'refund_requested', 'refunded');

-- 7. Lần thử có tiền tệ khác VND hoặc txn_ref sai định dạng.
--    Định dạng hiện tại: ML{order_id}T{attempt_no}R{8 ký tự chữ/số} (thêm phần ngẫu nhiên từ 13/12/2026);
--    lần thử tạo trước đó dạng ML{order_id}T{attempt_no} vẫn hợp lệ.
SELECT N'7. Lần thử sai tiền tệ hoặc sai txn_ref' AS check_name, COUNT(*) AS problem_rows
FROM dbo.payment_attempts
WHERE currency <> 'VND'
   OR (txn_ref <> CONCAT('ML', order_id, 'T', attempt_no)
       AND txn_ref NOT LIKE CONCAT('ML', order_id, 'T', attempt_no, 'R', REPLICATE('[0-9A-Z]', 8)));

-- 8. Lần thử pending đã quá hạn URL (tham khảo; sẽ chuyển expired khi khách tạo lại yêu cầu).
SELECT N'8. (tham khảo) Lần thử pending đã quá hạn URL' AS check_name, COUNT(*) AS rows_found
FROM dbo.payment_attempts WHERE status = 'pending' AND expires_at < SYSUTCDATETIME();

-- 9. Đơn cần đối soát (tham khảo cho Admin).
SELECT N'9. (tham khảo) Đơn needs_review' AS check_name, COUNT(*) AS rows_found
FROM dbo.orders WHERE payment_status = 'needs_review';

-- 10. Lô vận chuyển: đơn đã hủy nhưng lô đang giao/đã giao; đã giao thiếu thời điểm.
SELECT N'10. Lô vận chuyển mâu thuẫn với đơn' AS check_name, COUNT(*) AS problem_rows
FROM dbo.shipments s JOIN dbo.orders o ON o.order_id = s.order_id
WHERE (o.order_status = 'cancelled' AND s.status IN ('shipping', 'delivered'))
   OR (s.status = 'delivered' AND s.delivered_at IS NULL)
   OR (s.status IN ('shipping', 'delivered', 'delivery_failed') AND s.shipped_at IS NULL);

-- 11. Giao thất bại phải có bản ghi lần giao kèm lý do và hướng xử lý.
SELECT N'11. Giao thất bại thiếu lý do/hướng xử lý' AS check_name, COUNT(*) AS problem_rows
FROM dbo.shipments s
WHERE s.status = 'delivery_failed'
  AND NOT EXISTS (SELECT 1 FROM dbo.delivery_attempts d WHERE d.shipment_id = s.shipment_id
                  AND LEN(d.failure_reason) > 0 AND LEN(d.next_action) > 0);

-- 11b. Lâm Đồng thuộc Z3 (leader xác nhận 11/12).
SELECT N'11b. Lâm Đồng không thuộc Z3' AS check_name, COUNT(*) AS problem_rows
FROM dbo.provinces WHERE name LIKE N'%Lâm Đồng%' AND zone_code <> 'Z3';

-- 11c. Lô đã sẵn sàng giao/đang giao/đã giao nhưng đơn VNPay chưa paid (vi phạm điều kiện leader 11/12; dữ liệu cũ có thể có).
SELECT N'11c. Lô từ ready_to_ship trở đi nhưng đơn VNPay chưa paid' AS check_name, COUNT(*) AS problem_rows
FROM dbo.shipments s JOIN dbo.orders o ON o.order_id = s.order_id
WHERE o.payment_method = 'VNPAY' AND o.payment_status <> 'paid'
  AND s.status IN ('ready_to_ship', 'shipping', 'delivered', 'delivery_failed');

-- 11d. Lô từ ready_to_ship trở đi của đơn VNPay nhưng đơn chưa vào sản xuất (điều kiện thứ hai của assertReadyToShip;
--      completed là bước sau handed_over nên hợp lệ).
SELECT N'11d. Lô từ ready_to_ship trở đi nhưng đơn VNPay chưa vào sản xuất' AS check_name, COUNT(*) AS problem_rows
FROM dbo.shipments s JOIN dbo.orders o ON o.order_id = s.order_id
WHERE o.payment_method = 'VNPAY' AND o.order_status NOT IN ('in_production', 'handed_over', 'completed')
  AND s.status IN ('ready_to_ship', 'shipping', 'delivered', 'delivery_failed');

-- 12. Đơn chưa có lô vận chuyển (tham khảo; chạy phần 2 trên local nếu cần thử màn Admin).
SELECT N'12. (tham khảo) Đơn chưa hủy chưa có lô vận chuyển' AS check_name, COUNT(*) AS rows_found
FROM dbo.orders o WHERE o.order_status <> 'cancelled' AND NOT EXISTS (SELECT 1 FROM dbo.shipments s WHERE s.order_id = o.order_id);

-- 13. Chỉ mục phần 1 (tham khảo: 0 nghĩa là chưa chạy phần 1).
SELECT N'13. (tham khảo) Số chỉ mục GĐ3 đã có (mong đợi 3 sau phần 1)' AS check_name, COUNT(*) AS rows_found
FROM sys.indexes WHERE name IN (N'IX_orders_payment_admin', N'IX_shipments_status_updated', N'IX_shipments_tracking_code');

-- 14. Snapshot phí trong đơn phải khớp phiên bản biểu phí đã lưu (shipping_zone + rate_version) và vùng của tỉnh:
--     phí = 0 khi tiền hàng sau voucher (subtotal - discount_total) >= free_threshold, ngược lại = fee (không cộng surcharge).
--     Đơn thiếu dòng biểu phí tương ứng cũng tính là lỗi.
--     JOIN provinces là INNER JOIN nhưng không bỏ sót đơn: orders.province_code NOT NULL và có khóa ngoại
--     FK_base_orders_73 WITH CHECK → provinces(province_code) (create-tables.sql dòng 412 và 1122–1123), nên mọi đơn đều có đúng một tỉnh.
--     shipping_rates dùng LEFT JOIN để đơn thiếu biểu phí vẫn được đếm là lỗi.
SELECT N'14. Phí vận chuyển trong đơn lệch biểu phí/vùng đã lưu' AS check_name, COUNT(*) AS problem_rows
FROM dbo.orders o
JOIN dbo.provinces p ON p.province_code = o.province_code
LEFT JOIN dbo.shipping_rates r ON r.zone_code = o.shipping_zone AND r.rate_version = o.rate_version
WHERE r.rate_id IS NULL
   OR p.zone_code <> o.shipping_zone
   OR o.shipping_fee <> CASE WHEN r.free_threshold IS NOT NULL AND o.subtotal - o.discount_total >= r.free_threshold THEN 0 ELSE r.fee END;
