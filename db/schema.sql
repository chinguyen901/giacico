-- Chạy toàn bộ file này trong Neon SQL Editor.
-- CẢNH BÁO: DROP TABLE xóa sạch dữ liệu cũ (call_interactions/call_events/call_raw_payloads
-- từ thiết kế trước). Chỉ chạy khi đã chấp nhận mất dữ liệu test cũ.

DROP TABLE IF EXISTS call_raw_payloads;
DROP TABLE IF EXISTS call_events;
DROP TABLE IF EXISTS call_interactions;

-- Thiết kế mới: mỗi event Webex gửi lên là một dòng riêng (append-only, không upsert).
-- Tập trung đúng 2 thứ cần: header raw + media stream raw. raw_payload giữ toàn bộ
-- JSON gốc để không bao giờ mất dữ liệu, kể cả khi field nào đó chưa được map.
CREATE TABLE IF NOT EXISTS call_captures (
  id TEXT PRIMARY KEY,
  interaction_id TEXT,
  event_type TEXT,
  headers_raw TEXT,
  media_stream_raw TEXT,
  raw_payload JSONB,
  received_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_call_captures_interaction_id ON call_captures (interaction_id);
CREATE INDEX IF NOT EXISTS idx_call_captures_received_at ON call_captures (received_at);
