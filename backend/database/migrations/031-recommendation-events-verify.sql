-- 031 · Kiểm tra đề xuất sản phẩm — CHỈ ĐỌC. Trả bảng check_name/problem_rows; mọi dòng phải bằng 0.
SET NOCOUNT ON;
DECLARE @t INT = OBJECT_ID(N'dbo.recommendation_events', N'U');
SELECT check_name, problem_rows FROM (VALUES
  ('table_exists', CASE WHEN @t IS NULL THEN 1 ELSE 0 END),
  ('columns', 7 - (SELECT COUNT(*) FROM sys.columns c WHERE c.object_id = @t AND (
       (c.name = 'event_id' AND c.system_type_id = TYPE_ID('bigint') AND c.is_identity = 1 AND c.is_nullable = 0)
    OR (c.name = 'user_id' AND c.system_type_id = TYPE_ID('int') AND c.is_nullable = 1)
    OR (c.name = 'visitor_hash' AND c.system_type_id = TYPE_ID('binary') AND c.max_length = 32 AND c.is_nullable = 1)
    OR (c.name = 'event_type' AND c.system_type_id = TYPE_ID('varchar') AND c.max_length = 24 AND c.is_nullable = 0)
    OR (c.name = 'product_id' AND c.system_type_id = TYPE_ID('int') AND c.is_nullable = 1)
    OR (c.name = 'search_term' AND c.system_type_id = TYPE_ID('nvarchar') AND c.max_length = 200 AND c.is_nullable = 1)
    OR (c.name = 'created_at' AND c.system_type_id = TYPE_ID('datetime2') AND c.is_nullable = 0)))),
  ('foreign_keys_trusted', 2 - (SELECT COUNT(*) FROM sys.foreign_keys WHERE parent_object_id = @t
      AND name IN (N'FK_recommendation_events_user', N'FK_recommendation_events_product') AND is_disabled = 0 AND is_not_trusted = 0)),
  ('checks_trusted', 3 - (SELECT COUNT(*) FROM sys.check_constraints WHERE parent_object_id = @t
      AND name IN (N'CK_recommendation_events_type', N'CK_recommendation_events_actor', N'CK_recommendation_events_payload')
      AND is_disabled = 0 AND is_not_trusted = 0)),
  ('indexes', 3 - (SELECT COUNT(*) FROM sys.indexes WHERE object_id = @t
      AND name IN (N'IX_recommendation_events_user', N'IX_recommendation_events_visitor', N'IX_recommendation_events_created'))),
  ('rows_without_actor', (SELECT COUNT(*) FROM dbo.recommendation_events WHERE user_id IS NULL AND visitor_hash IS NULL)),
  ('product_views_unchanged', CASE WHEN (SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.product_views')
      AND name IN ('user_id', 'product_id', 'last_viewed_at', 'view_count')) = 4
      AND (SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.product_views')) = 4 THEN 0 ELSE 1 END)
) AS checks(check_name, problem_rows);
